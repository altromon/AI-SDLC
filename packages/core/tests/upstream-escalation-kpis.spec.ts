import { describe, it, expect, afterEach } from 'vitest';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import { parseCommitTrailers, formatCommitTrailers, CommitKpiRecord } from '../src/git/trailers.js';
import {
  accumulateEscalationSummary,
  aggregateCommitKpiRecords,
  formatEscalationLines,
  formatPrKpiMarkdown,
} from '../src/reporters/pr-kpis.js';
import { aggregateReleaseKpis, formatReleaseKpiMarkdown, ReleaseKpiReport } from '../src/reporters/release-kpis.js';
import { renderDashboardHtml } from '../src/reporters/dashboard-html.js';
import { OpenSpecAdapter } from '../src/adapters/sdd/openspec.js';
import { SpecKitAdapter } from '../src/adapters/sdd/speckit.js';
import {
  auditActiveHandoffsWithoutTasks,
  auditHandoffEscalations,
  validateEscalationRounds,
  verifyTasksGovernance,
} from '../src/verifiers/governance.js';
import { integrateSddChange, validateWorkspaceEscalations } from '../src/adapters/sdd/integration.js';
import { verifyArtifactsSchemas, parseStructuredObject } from '../src/verifiers/schemas.js';

function makeCommitRecord(overrides: Partial<CommitKpiRecord> = {}): CommitKpiRecord {
  return {
    sha: 'abc1234567890',
    authorName: 'Test Agent',
    authorEmail: 'agent@example.com',
    date: '2026-11-28T12:00:00Z',
    subject: 'feat(TSK-001): implement feature',
    trailers: {
      taskId: 'TSK-001',
      parentRef: 'CHG-001',
      authorType: 'agent',
      aiModel: 'gemini-4',
      promptTokens: 1000,
      completionTokens: 500,
      activeTimeSeconds: 120,
    },
    linesAdded: 50,
    linesDeleted: 10,
    isBugFix: false,
    ...overrides,
  };
}

describe('Upstream Escalation Tracking: Trailers, KPIs, Dashboard & Governance', () => {
  const tempDirs: string[] = [];

  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('parses and formats Escalation-Target trailer round-trip and ignores invalid/empty values', () => {
    const arch = parseCommitTrailers('fix: update design\n\nEscalation-Target: ARCHITECTURE\n');
    const prod = parseCommitTrailers('docs: clarify UC\n\nEscalation-Target: product\n');
    const invalid = parseCommitTrailers('chore: misc\n\nEscalation-Target: UNKNOWN\n');
    const empty = parseCommitTrailers('chore: misc\n\nEscalation-Target:   \n');
    const none = parseCommitTrailers('feat: normal commit\n');

    expect(arch.escalationTarget).toBe('ARCHITECTURE');
    expect(prod.escalationTarget).toBe('PRODUCT');
    expect(invalid.escalationTarget).toBeUndefined();
    expect(empty.escalationTarget).toBeUndefined();
    expect(none.escalationTarget).toBeUndefined();

    const formatted = formatCommitTrailers({
      taskId: 'TSK-001',
      authorType: 'agent',
      aiModel: 'gemini-4',
      escalationTarget: 'ARCHITECTURE',
    });
    expect(formatted).toContain('Escalation-Target: ARCHITECTURE');
    expect(parseCommitTrailers(formatted).escalationTarget).toBe('ARCHITECTURE');
  });

  it('accumulateEscalationSummary handles empty, valid, invalid target, and NaN token guards', () => {
    expect(accumulateEscalationSummary([])).toEqual({
      architecture: 0,
      product: 0,
      total: 0,
      reworkTokens: 0,
      reworkTimeSeconds: 0,
    });

    const malformed = makeCommitRecord({
      trailers: {
        authorType: 'agent',
        escalationTarget: 'UNKNOWN' as any,
        promptTokens: Number.NaN,
        completionTokens: 100,
        activeTimeSeconds: 60,
      },
    });
    const lowercaseValid = makeCommitRecord({
      trailers: {
        authorType: 'agent',
        escalationTarget: 'architecture' as any,
        promptTokens: Number.NaN,
        completionTokens: 200,
        activeTimeSeconds: 30,
      },
    });

    const res = accumulateEscalationSummary([malformed, lowercaseValid]);
    expect(res).toEqual({
      architecture: 1,
      product: 0,
      total: 1,
      reworkTokens: 200,
      reworkTimeSeconds: 30,
    });
  });

  it('aggregates and formats upstream escalations in PR KPIs', () => {
    const records: CommitKpiRecord[] = [
      makeCommitRecord(),
      makeCommitRecord({
        sha: 'def222',
        subject: 'fix(TSK-001): redesign port contract',
        trailers: {
          taskId: 'TSK-001',
          authorType: 'agent',
          aiModel: 'gemini-4',
          escalationTarget: 'ARCHITECTURE',
          promptTokens: 2000,
          completionTokens: 1000,
          activeTimeSeconds: 300,
        },
      }),
      makeCommitRecord({
        sha: 'ghi333',
        subject: 'docs(TSK-001): clarify BR-001 via grill-me',
        trailers: {
          taskId: 'TSK-001',
          authorType: 'agent',
          aiModel: 'gemini-4',
          escalationTarget: 'PRODUCT',
          promptTokens: 1500,
          completionTokens: 500,
          activeTimeSeconds: 180,
        },
      }),
    ];

    const agg = aggregateCommitKpiRecords(records, 'main', 'feat/CHG-001');
    expect(agg.escalationSummary).toEqual({
      architecture: 1,
      product: 1,
      total: 2,
      reworkTokens: 5000,
      reworkTimeSeconds: 480,
    });

    const md = formatPrKpiMarkdown(agg);
    expect(md).toContain('**Upstream Escalations:** 2 (Architecture: 1, Product: 1, Rework Tokens: 5,000, Rework Time: 8 min)');
  });

  it('omits escalation line in PR KPI markdown when total is 0', () => {
    expect(formatEscalationLines(undefined)).toEqual([]);
    expect(formatEscalationLines({ architecture: 0, product: 0, total: 0, reworkTokens: 0, reworkTimeSeconds: 0 })).toEqual([]);
    const agg = aggregateCommitKpiRecords([makeCommitRecord()], 'main', 'feat/CHG-001');
    expect(agg.escalationSummary?.total).toBe(0);
    expect(formatPrKpiMarkdown(agg)).not.toContain('Upstream Escalations');
  });

  it('aggregates release KPIs end-to-end from git trailers and formats markdown with/without escalations', () => {
    const repoDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-rel-esc-'));
    tempDirs.push(repoDir);
    execFileSync('git', ['init', '-b', 'main'], { cwd: repoDir });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: repoDir });
    execFileSync('git', ['config', 'user.name', 'Tester'], { cwd: repoDir });

    fs.writeFileSync(path.join(repoDir, 'a.txt'), 'init\n');
    execFileSync('git', ['add', '.'], { cwd: repoDir });
    execFileSync('git', ['commit', '-m', 'chore: init'], { cwd: repoDir });

    execFileSync('git', ['checkout', '-b', 'release/v1.0.0'], { cwd: repoDir });
    fs.writeFileSync(path.join(repoDir, 'a.txt'), 'init\nfix\n');
    execFileSync('git', ['add', '.'], { cwd: repoDir });
    execFileSync(
      'git',
      [
        'commit',
        '-m',
        'fix(TSK-001): arch redesign\n\nTask-ID: TSK-001\nAuthor-Type: agent\nAI-Model: gemini-4\nEscalation-Target: ARCHITECTURE\nPrompt-Tokens: 3000\nCompletion-Tokens: 1500\nActive-Time-Seconds: 600',
      ],
      { cwd: repoDir }
    );

    const releaseReport = aggregateReleaseKpis('release/v1.0.0', 'main', { cwd: repoDir });
    expect(releaseReport.escalationSummary).toEqual({
      architecture: 1,
      product: 0,
      total: 1,
      reworkTokens: 4500,
      reworkTimeSeconds: 600,
    });

    const mdWithEsc = formatReleaseKpiMarkdown(releaseReport);
    expect(mdWithEsc).toContain('| **Upstream Escalations** | 1 (Arch: 1, Prod: 0) — 4,500 tokens / 0.2h (10 min) | 4,500 tokens | **100%** |');

    const reportWithoutEsc: ReleaseKpiReport = { ...releaseReport, escalationSummary: undefined };
    expect(formatReleaseKpiMarkdown(reportWithoutEsc)).not.toContain('Upstream Escalations');
  });

  it('renders Upstream Escalations card in dashboard HTML with dynamic branch filter IDs', () => {
    const aggWithEsc = aggregateCommitKpiRecords(
      [
        makeCommitRecord({
          trailers: {
            taskId: 'TSK-001',
            authorType: 'agent',
            aiModel: 'gemini-4',
            escalationTarget: 'PRODUCT',
            promptTokens: 500,
            completionTokens: 500,
            activeTimeSeconds: 60,
          },
        }),
      ],
      'main',
      'feat/CHG-001'
    );

    const html = renderDashboardHtml(
      { elements: [] } as any,
      {
        gate: { success: true, analyzedFiles: 1, evaluatedFunctions: 1, compliantFunctions: 1, violations: [], warnings: [], results: [], policy: { min_line_coverage: 80, max_cyclomatic_complexity: 10, max_cognitive_complexity: 15, min_maintainability_index: 50, max_function_lines: 40 } } as any,
        gov: { success: true, totalTasks: 1, verifiedCount: 1, unverifiedCount: 0, riskCounts: {}, modeCounts: {}, tasks: [], violations: [], unassignedDesignScope: [], reportMarkdown: '' },
        cov: { success: true, totalRequirements: 1, passedRequirements: 1, coveredRequirements: 1, uncoveredRequirements: [], coveragePercent: 100, details: [], reportMarkdown: '', thresholds: { min_line_coverage: 80 } } as any,
        codeCoverage: null,
        trace: { success: true, totalRequirements: 1, tracedRequirements: 1, untracedRequirements: [], traceabilityPercent: 100, rows: [], reportMarkdown: '' } as any,
        manuals: { success: true, status: 'PASSED', enforcementMode: 'strict', branch: 'feat/CHG-001', profile: 'minor', userManuals: [], productionManuals: [], violations: [], warnings: [], coverage: { totalUserManuals: 0, totalProductionManuals: 0, missingUserManuals: 0, missingProductionManuals: 0 }, reportMarkdown: '' } as any,
        activePrKpi: aggWithEsc,
        totalTelemetry: aggWithEsc,
        activeBranch: 'feat/CHG-001',
        branchTelemetries: { 'feat/CHG-001': aggWithEsc },
        history: [],
      }
    );

    expect(html).toContain('id="card-escalations-wrap"');
    expect(html).toContain('id="card-escalations">1<');
    expect(html).toContain('id="card-escalations-detail">Arch: 0 | Prod: 1<');
    expect(html).toContain("document.getElementById('card-escalations-wrap')");
  });

  it('preserves existing escalations[] when OpenSpecAdapter.depositSidecar re-deposits without escalations', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-deposit-esc-'));
    tempDirs.push(tmpRoot);
    const adapter = new OpenSpecAdapter();

    adapter.depositSidecar({
      rootDir: tmpRoot,
      changeId: 'CHG-123',
      handoff: {
        id: 'HOF-CHG-123',
        type: 'handoff',
        changeId: 'CHG-123',
        subgraph: { requirements: ['FR-123'] },
        escalations: [
          { target: 'ARCHITECTURE', round: 1, reportedBy: 'agent-developer', reason: 'Fix port', status: 'resolved' },
        ],
      },
    });

    // Re-deposit updated subgraph without passing escalations
    adapter.depositSidecar({
      rootDir: tmpRoot,
      changeId: 'CHG-123',
      handoff: {
        id: 'HOF-CHG-123',
        type: 'handoff',
        changeId: 'CHG-123',
        subgraph: { requirements: ['FR-123', 'FR-124'] },
      },
    });

    const loaded = adapter.loadSidecar(adapter.getChangeWorkspaceDir(tmpRoot, 'CHG-123'));
    expect(loaded?.escalations).toHaveLength(1);
    expect(loaded?.escalations?.[0].target).toBe('ARCHITECTURE');

    // SpecKitAdapter also preserves existing escalations[] on re-deposit
    const specKitRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-speckit-esc-'));
    tempDirs.push(specKitRoot);
    const specKit = new SpecKitAdapter();
    specKit.depositSidecar({
      rootDir: specKitRoot,
      changeId: 'CHG-124',
      handoff: {
        id: 'HOF-CHG-124',
        type: 'handoff',
        changeId: 'CHG-124',
        subgraph: { requirements: ['FR-124'] },
        escalations: [
          { target: 'PRODUCT', round: 2, reportedBy: 'agent-qa-engineer', reason: 'Clarify BR', status: 'resolved' },
        ],
      },
    });
    specKit.depositSidecar({
      rootDir: specKitRoot,
      changeId: 'CHG-124',
      handoff: {
        id: 'HOF-CHG-124',
        type: 'handoff',
        changeId: 'CHG-124',
        subgraph: { requirements: ['FR-124', 'FR-125'] },
      },
    });
    const loadedSpecKit = specKit.loadSidecar(specKit.getChangeWorkspaceDir(specKitRoot, 'CHG-124'));
    expect(loadedSpecKit?.escalations).toHaveLength(1);
    expect(loadedSpecKit?.escalations?.[0].target).toBe('PRODUCT');
    const prepared = specKit.prepareDepositPayload(specKit.getChangeWorkspaceDir(specKitRoot, 'CHG-124'), {
      changeId: 'CHG-124',
      handoff: { id: 'CHG-124', type: 'handoff', changeId: 'CHG-124', subgraph: { requirements: ['FR-124'] } },
    });
    expect(prepared.id).toBe('HOF-CHG-124');
    expect(prepared.escalations).toHaveLength(1);
  });

  it('enforces Anti-Ping-Pong cap, invalid rounds, missing tasks.md, and open escalation gate in governance', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-esc-gov-'));
    tempDirs.push(tmpRoot);
    const changeDir = path.join(tmpRoot, 'specs', 'changes', 'active', 'CHG-999');
    fs.mkdirSync(changeDir, { recursive: true });

    // 1. Bypass attempt without tasks.md -> still caught!
    fs.writeFileSync(
      path.join(changeDir, 'handoff.yaml'),
      `id: HOF-CHG-999
type: handoff
changeId: CHG-999
subgraph:
  requirements:
    - FR-999
escalations:
  - target: ARCHITECTURE
    round: 3
    reportedBy: agent-qa-engineer
    reason: Missing tasks.md bypass
    status: open
`,
      'utf-8'
    );
    const orphanRes = verifyTasksGovernance({ rootDir: tmpRoot });
    expect(orphanRes.success).toBe(false);
    expect(orphanRes.violations.some((v) => v.includes('Anti-Ping-Pong Escalation Cap exceeded'))).toBe(true);

    const directOrphanViolations: string[] = [];
    auditActiveHandoffsWithoutTasks(tmpRoot, new Set(), directOrphanViolations);
    expect(directOrphanViolations.some((v) => v.includes('Anti-Ping-Pong Escalation Cap exceeded'))).toBe(true);

    const directRoundViolations: string[] = [];
    validateEscalationRounds('CHG-999', [{ target: 'ARCHITECTURE', round: -1, reportedBy: 'agent-qa-engineer', reason: 'Neg', status: 'open' }], directRoundViolations);
    expect(directRoundViolations.some((v) => v.includes('Invalid upstream escalation round'))).toBe(true);

    // 2. Open escalation with IN_PROGRESS task does NOT false-fail
    fs.writeFileSync(
      path.join(changeDir, 'tasks.md'),
      `---
tasks:
  - id: TSK-999-01
    title: Implement core
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    assigned-to: agent-developer
    status: IN_PROGRESS
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test
---
`,
      'utf-8'
    );
    fs.writeFileSync(
      path.join(changeDir, 'handoff.yaml'),
      `id: HOF-CHG-999
type: handoff
changeId: CHG-999
subgraph:
  requirements:
    - FR-999
escalations:
  - target: ARCHITECTURE
    round: 1
    reportedBy: agent-developer
    reason: Missing port contract
    status: OPEN
`,
      'utf-8'
    );
    expect(verifyTasksGovernance({ rootDir: tmpRoot }).success).toBe(true);

    // 3. All tasks COMPLETED with OPEN (uppercase) escalation -> blocked
    fs.writeFileSync(
      path.join(changeDir, 'tasks.md'),
      `---
tasks:
  - id: TSK-999-01
    title: Implement core
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    assigned-to: agent-developer
    status: COMPLETED
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test
---
`,
      'utf-8'
    );
    const openRes = verifyTasksGovernance({ rootDir: tmpRoot });
    expect(openRes.success).toBe(false);
    expect(openRes.violations.some((v) => v.includes('Unresolved upstream escalation'))).toBe(true);

    // 4. 3 entries with round <= 2 -> blocked by escalations.length > 2
    const violationsLen: string[] = [];
    fs.writeFileSync(
      path.join(changeDir, 'handoff.yaml'),
      `id: HOF-CHG-999
type: handoff
changeId: CHG-999
subgraph:
  requirements:
    - FR-999
escalations:
  - target: ARCHITECTURE
    round: 1
    reportedBy: agent-developer
    reason: First
    status: resolved
  - target: PRODUCT
    round: 2
    reportedBy: agent-qa-engineer
    reason: Second
    status: resolved
  - target: ARCHITECTURE
    round: 2
    reportedBy: agent-developer
    reason: Third sneaky
    status: resolved
`,
      'utf-8'
    );
    auditHandoffEscalations(changeDir, [], violationsLen);
    expect(violationsLen.some((v) => v.includes('Anti-Ping-Pong Escalation Cap exceeded'))).toBe(true);

    // 5. Invalid round <= 0 -> blocked
    const violationsInvalidRound: string[] = [];
    fs.writeFileSync(
      path.join(changeDir, 'handoff.yaml'),
      `id: HOF-CHG-999
type: handoff
changeId: CHG-999
subgraph:
  requirements:
    - FR-999
escalations:
  - target: ARCHITECTURE
    round: 0
    reportedBy: agent-developer
    reason: Zero round
    status: resolved
`,
      'utf-8'
    );
    auditHandoffEscalations(changeDir, [], violationsInvalidRound);
    expect(violationsInvalidRound.some((v) => v.includes('Invalid upstream escalation round'))).toBe(true);

    // 6. Round <= 2 and resolved -> passes
    fs.writeFileSync(
      path.join(changeDir, 'handoff.yaml'),
      `id: HOF-CHG-999
type: handoff
changeId: CHG-999
subgraph:
  requirements:
    - FR-999
escalations:
  - target: PRODUCT
    round: 2
    reportedBy: agent-qa-engineer
    reason: Clarified BR-001 via grill-me
    status: resolved
`,
      'utf-8'
    );
    expect(verifyTasksGovernance({ rootDir: tmpRoot }).success).toBe(true);
  });

  it('blocks boolean round values, preserves escalations when empty array passed, validates alternate sidecars, blocks sdd_integrate on open escalations, and accepts agent-auditor/agent-adversary in agent-handoff schema', () => {
    // 1. Boolean round value must be rejected
    const boolViolations: string[] = [];
    validateEscalationRounds(
      'CHG-999',
      [{ target: 'ARCHITECTURE', round: true as unknown as number, reportedBy: 'agent-developer', reason: 'Bool bypass', status: 'open' }],
      boolViolations
    );
    expect(boolViolations.some((v) => v.includes('Invalid upstream escalation round'))).toBe(true);

    // 2. Empty escalations: [] must NOT wipe existing escalations in OpenSpecAdapter or SpecKitAdapter
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-esc-hardening-'));
    tempDirs.push(tmpRoot);
    const openSpec = new OpenSpecAdapter();
    openSpec.depositSidecar({
      rootDir: tmpRoot,
      changeId: 'CHG-888',
      handoff: {
        id: 'HOF-CHG-888',
        type: 'handoff',
        changeId: 'CHG-888',
        subgraph: { requirements: ['FR-888'] },
        escalations: [{ target: 'PRODUCT', round: 1, reportedBy: 'agent-qa-engineer', reason: 'Ambiguous BR', status: 'resolved' }],
      },
    });
    openSpec.depositSidecar({
      rootDir: tmpRoot,
      changeId: 'CHG-888',
      handoff: {
        id: 'HOF-CHG-888',
        type: 'handoff',
        changeId: 'CHG-888',
        subgraph: { requirements: ['FR-888'] },
        escalations: [],
      },
    });
    const reloadedOpenSpec = openSpec.loadSidecar(openSpec.getChangeWorkspaceDir(tmpRoot, 'CHG-888'));
    expect(reloadedOpenSpec?.escalations).toHaveLength(1);

    // 3. Alternate sidecar filenames (handoff.yml, handoff.json) must be validated by verifyArtifactsSchemas
    const schemasDir = path.join(tmpRoot, 'schemas');
    fs.cpSync(path.join(process.cwd(), 'schemas'), schemasDir, { recursive: true });
    const ymlChangeDir = path.join(tmpRoot, 'specs', 'changes', 'active', 'CHG-YML');
    fs.mkdirSync(ymlChangeDir, { recursive: true });
    fs.writeFileSync(
      path.join(ymlChangeDir, 'handoff.yml'),
      `id: HOF-CHG-YML
type: handoff
changeId: CHG-YML
subgraph:
  requirements: [FR-001]
escalations:
  - target: INVALID_TARGET
    round: 1
    reportedBy: agent-developer
    reason: Bad target
    status: open
`,
      'utf-8'
    );
    const schemaRes = verifyArtifactsSchemas({ rootDir: tmpRoot, targetPath: ymlChangeDir });
    expect(schemaRes.success).toBe(false);
    expect(schemaRes.violations.some((v) => v.filePath.endsWith('handoff.yml'))).toBe(true);

    // 4. agent-handoff.schema.json must accept agent-auditor and agent-adversary as acting-role
    const agentHandoffDir = path.join(tmpRoot, 'specs', 'changes', 'active', 'CHG-AHOF');
    fs.mkdirSync(agentHandoffDir, { recursive: true });
    fs.writeFileSync(
      path.join(agentHandoffDir, 'checkpoint-handoff.md'),
      `---
id: AHOF-CP1-001
type: agent-handoff
completed-phase: Checkpoint 1
acting-role: agent-adversary
autonomy-mode: HUMAN_REVIEW_PLAN
deliverables:
  - specs/changes/active/CHG-AHOF/design.md
suggested-prompt: Act as agent-system-architect and fix SPOF.
---
# Handoff
`,
      'utf-8'
    );
    const agentHandoffSchemaRes = verifyArtifactsSchemas({ rootDir: tmpRoot, targetPath: agentHandoffDir });
    expect(agentHandoffSchemaRes.violations).toEqual([]);
    expect(agentHandoffSchemaRes.success).toBe(true);

    // 5. integrateSddChange must block when handoff.yaml has an open escalation
    const intChangeDir = path.join(tmpRoot, 'specs', 'changes', 'active', 'CHG-OPEN-INT');
    fs.mkdirSync(intChangeDir, { recursive: true });
    fs.writeFileSync(
      path.join(intChangeDir, 'handoff.yaml'),
      `id: HOF-CHG-OPEN-INT
type: handoff
changeId: CHG-OPEN-INT
subgraph:
  requirements: [FR-001]
escalations:
  - target: ARCHITECTURE
    round: 1
    reportedBy: agent-developer
    reason: Unresolved contract defect
    status: open
`,
      'utf-8'
    );
    fs.writeFileSync(
      path.join(intChangeDir, 'tasks.md'),
      `---
id: TSK-PLAN-CHG-OPEN-INT
type: task-plan
change-id: CHG-OPEN-INT
version: 1.0.0
tasks:
  - id: TSK-001
    title: Implement feature
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    assigned-to: agent-developer
    status: COMPLETED
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test
---
`,
      'utf-8'
    );
    const intRes = integrateSddChange({ rootDir: tmpRoot, changeId: 'CHG-OPEN-INT' });
    expect(intRes.success).toBe(false);
    expect(intRes.errors.some((e) => e.includes('Unresolved upstream escalation'))).toBe(true);

    // 6. formatCommitTrailers normalizes escalationTarget case
    const normTrailer = formatCommitTrailers({ escalationTarget: 'product' as any });
    expect(normTrailer).toContain('Escalation-Target: PRODUCT');

    // 7. Direct helper unit checks (validateWorkspaceEscalations & parseStructuredObject)
    expect(validateWorkspaceEscalations(intChangeDir, ['TSK-001'])).toContain('Unresolved upstream escalation');
    expect(parseStructuredObject('{"ok":true}', true)).toEqual({ ok: true });
    expect(parseStructuredObject('invalid: [', false)).toBeNull();
  });
});
