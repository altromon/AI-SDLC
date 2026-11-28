/**
 * AI-SDLC: Tasks Governance and Autonomy Classification Verifier
 */

import * as fs from 'fs';
import * as path from 'path';
import yaml from 'js-yaml';
import { canonicalSort } from '../utils/fs.js';
import { resolveDeterministicDate } from '../utils/time.js';
import {
  AutonomyMode,
  GovernanceOptions,
  GovernanceResult,
  TaskItem,
  TaskSummary,
  VALID_AUTONOMY_MODES,
} from '../types/index.js';
import { loadProductHandoffSidecar } from '../adapters/sdd/index.js';

interface TasksFrontmatter {
  tasks: TaskItem[];
  [key: string]: unknown;
}

function parseTaskVerification(rawVerification: unknown): TaskItem['verification'] {
  const verification: TaskItem['verification'] = {};
  if (rawVerification && typeof rawVerification === 'object') {
    const v = rawVerification as Record<string, unknown>;
    if (typeof v['method'] === 'string') verification.method = v['method'];
    if (typeof v['command-or-criteria'] === 'string') verification.criteria = v['command-or-criteria'];
  }
  return verification;
}

function parseOptionalStringList(val: unknown): string[] | undefined {
  if (Array.isArray(val)) {
    return val.map(String).filter(Boolean);
  }
  return undefined;
}

function mapRawTaskItem(t: Record<string, unknown>): TaskItem {
  return {
    id: typeof t['id'] === 'string' ? t['id'] : String(t['id'] ?? ''),
    title: typeof t['title'] === 'string' ? t['title'] : undefined,
    complexity: typeof t['complexity'] === 'string' ? t['complexity'] : undefined,
    riskLevel: typeof t['risk-level'] === 'string' ? t['risk-level'] : undefined,
    autonomyMode: typeof t['autonomy-mode'] === 'string' ? t['autonomy-mode'] : undefined,
    assignedTo: typeof t['assigned-to'] === 'string' ? t['assigned-to'] : undefined,
    status: typeof t['status'] === 'string' ? t['status'] : undefined,
    blockingReason: typeof t['blocking-reason'] === 'string' ? t['blocking-reason'] : undefined,
    implementsComponents: parseOptionalStringList(t['implements-components']),
    satisfiesRequirements: parseOptionalStringList(t['satisfies-requirements']),
    implementsContracts: parseOptionalStringList(t['implements-contracts']),
    verification: parseTaskVerification(t['verification']),
  };
}

export function parseTasksDoc(content: string): { frontmatter: TasksFrontmatter; body: string } {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { frontmatter: { tasks: [] }, body: content };

  let parsed: unknown;
  try {
    parsed = yaml.load(match[1]);
  } catch {
    return { frontmatter: { tasks: [] }, body: content };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { frontmatter: { tasks: [] }, body: content };
  }

  const raw = parsed as Record<string, unknown>;
  const rawTasks = Array.isArray(raw['tasks']) ? (raw['tasks'] as Record<string, unknown>[]) : [];
  const tasks: TaskItem[] = rawTasks.map(mapRawTaskItem);

  const frontmatter: TasksFrontmatter = { ...raw, tasks };
  return { frontmatter, body: content.substring(match[0].length) };
}

export function walkTaskFiles(
  dir: string,
  fileList: string[] = [],
  excludeDirs: string[] = [
    'node_modules',
    '.git',
    'dist',
    '.changeset',
    'scratch',
    'test-scaffold',
    'fixtures',
    'templates',
    'examples',
  ]
): string[] {
  try {
    if (!fs.existsSync(dir)) return fileList;
    const files = fs.readdirSync(dir).sort(canonicalSort);
    for (const file of files) {
      const fullPath = path.join(dir, file);
      try {
        if (fs.statSync(fullPath).isDirectory()) {
          if (!excludeDirs.includes(file)) {
            walkTaskFiles(fullPath, fileList, excludeDirs);
          }
        } else if (
          (file.toLowerCase() === 'tasks.md' || file.endsWith('.tasks.md')) &&
          !file.includes('.template.')
        ) {
          fileList.push(fullPath);
        }
      } catch {
        // Ignore files unlinked concurrently
      }
    }
  } catch {
    // Ignore directories removed concurrently
  }
  return fileList;
}


const GOVERNANCE_GUIDELINES_MD = `## 3. Compliance Guidelines
1. No agent may start a task marked as \`HUMAN_REVIEW_PLAN\` without explicit human approval/comment in the issue/PR.
2. Tasks marked as \`AMBIGUOUS\` require a Q&A session or refinement of the SDD specification.
3. Every completed task must be accompanied by execution evidence of the specified verification command.`;

function formatAutonomyRow(
  mode: string,
  icon: string,
  count: number,
  totalTasks: number,
  aiRole: string,
  humanReq: string
): string {
  const pct = Math.round((count / (totalTasks || 1)) * 100);
  return `| **\`${mode}\`** | ${icon} | **${count}** | ${pct}% | ${aiRole} | ${humanReq} |`;
}

function buildAutonomyTable(modeCounts: Record<string, number>, totalTasks: number): string[] {
  return [
    `| Autonomy Mode | Status | Count | Percentage | AI Agent Role | Human Intervention Required |`,
    `| :--- | :---: | :---: | :---: | :--- | :--- |`,
    formatAutonomyRow('AUTONOMOUS', '🟢', modeCounts['AUTONOMOUS'] || 0, totalTasks, 'Autonomous planning and coding', 'Asynchronous final PR review'),
    formatAutonomyRow('HUMAN_REVIEW_PLAN', '🟡', modeCounts['HUMAN_REVIEW_PLAN'] || 0, totalTasks, 'Detailed plan elaboration', '**Explicit plan approval BEFORE coding**'),
    formatAutonomyRow('AMBIGUOUS', '🟠', modeCounts['AMBIGUOUS'] || 0, totalTasks, '**HALTED**: Coding prohibited', 'Refinement and clarification with Product Owner'),
    formatAutonomyRow('HIGH_RISK_MANUAL', '🔴', modeCounts['HIGH_RISK_MANUAL'] || 0, totalTasks, 'Pair-programming assistance only', '**Direct execution by human engineers**'),
  ];
}

function formatTaskSummaryRow(t: TaskSummary): string {
  const isConform = !t.riskAnomaly && t.hasVerification && t.validAutonomy;
  const icon = isConform ? '✅ OK' : '❌ GAP';
  const criteria = t.task.verification?.criteria || 'MISSING';
  const title = t.task.title || 'Untitled';
  const risk = t.task.riskLevel || 'MEDIUM';
  const mode = t.task.autonomyMode || 'UNKNOWN';
  const assigned = t.task.assignedTo || 'agent-developer';
  return `| **\`${t.task.id}\`** | \`${t.file}\` | ${title} | \`${risk}\` | \`${mode}\` | \`${criteria}\` | \`${assigned}\` | ${icon} |`;
}

const GOVERNANCE_TABLE_HEADER = [
  '| Task ID | Source File | Title | Risk | Autonomy | Concrete Verification Criterion | Assigned To | Status |',
  '| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :---: |',
];

export function generateGovernanceReportMarkdown(
  summaries: TaskSummary[],
  violationsCount: number,
  modeCounts: Record<string, number>,
  totalTasks: number
): string {
  const verdict = violationsCount === 0
    ? 'COMPLIANT (0 Governance Violations)'
    : `NON-COMPLIANT (${violationsCount} Violations detected)`;

  const rows = summaries.map(formatTaskSummaryRow);
  const sections = [
    `# 📋 Task Governance and Human Autonomy Classification Report\n\n> **Audit Date:** ${resolveDeterministicDate().toISOString()}\n> **Overall Verdict:** ${verdict}\n\n---`,
    `## 1. Project Autonomy Modes Distribution\n\n${buildAutonomyTable(modeCounts, totalTasks).join('\n')}\n\n---`,
    `## 2. Verifiable Tasks Detail and Acceptance Criteria\n\n${[...GOVERNANCE_TABLE_HEADER, ...rows].join('\n')}\n\n---`,
    GOVERNANCE_GUIDELINES_MD,
  ];
  return sections.join('\n\n');
}

function checkTaskSafetyViolation(t: TaskItem, isModeValid: boolean, hasVerification: boolean): string | null {
  if (
    t.autonomyMode === 'HIGH_RISK_MANUAL' &&
    t.assignedTo &&
    t.assignedTo.startsWith('agent-') &&
    t.assignedTo !== 'pair-human-agent'
  ) {
    return `[${t.id}] HIGH RISK task assigned to autonomous agent without human supervisor.`;
  }
  if (t.autonomyMode === 'AMBIGUOUS' && t.status === 'IN_PROGRESS') {
    return `[${t.id}] AMBIGUOUS task in progress: Must halt until clarification.`;
  }
  if (!hasVerification) {
    return `[${t.id}] Missing concrete verification criterion or command.`;
  }
  if (!isModeValid) {
    return `[${t.id}] Invalid autonomy mode: "${t.autonomyMode}".`;
  }
  return null;
}

function evaluateTaskItem(
  t: TaskItem,
  relPath: string
): { summary: TaskSummary; violation: string | null; unverified: boolean } {
  const isModeValid = VALID_AUTONOMY_MODES.includes(t.autonomyMode as AutonomyMode);
  const hasVerification = Boolean(
    t.verification && t.verification.criteria && t.verification.criteria.length > 3
  );
  const violation = checkTaskSafetyViolation(t, isModeValid, hasVerification);

  return {
    summary: {
      file: relPath,
      task: t,
      hasVerification,
      validAutonomy: isModeValid,
      riskAnomaly: Boolean(violation),
    },
    violation,
    unverified: !hasVerification,
  };
}

function updateGovernanceCounts(
  t: TaskItem,
  modeCounts: Record<string, number>,
  riskCounts: Record<string, number>
): void {
  if (t.autonomyMode && modeCounts[t.autonomyMode] !== undefined) {
    modeCounts[t.autonomyMode]++;
  }
  const risk = (t.riskLevel || 'MEDIUM').toUpperCase();
  if (riskCounts[risk] !== undefined) {
    riskCounts[risk]++;
  }
}

function parseTasksFromFile(file: string): TaskItem[] {
  if (!fs.existsSync(file)) return [];
  try {
    const content = fs.readFileSync(file, 'utf-8');
    const { frontmatter } = parseTasksDoc(content);
    return frontmatter.tasks || [];
  } catch {
    return [];
  }
}

function extractDesignExpectedScope(changeDir: string): string[] {
  const designFile = path.join(changeDir, 'design.md');
  if (!fs.existsSync(designFile)) return [];
  const expected: string[] = [];
  try {
    const { frontmatter } = parseTasksDoc(fs.readFileSync(designFile, 'utf-8'));
    if (typeof frontmatter['architecture-component'] === 'string') {
      expected.push(frontmatter['architecture-component']);
    }
    if (Array.isArray(frontmatter['architecture-components'])) {
      expected.push(...frontmatter['architecture-components'].map(String));
    }
  } catch {
    // Ignore read errors
  }
  return expected;
}

function extractHandoffExpectedScope(changeDir: string, maxUc = 1, violations?: string[]): string[] {
  const handoff = loadProductHandoffSidecar(changeDir);
  if (!handoff?.subgraph) return [];
  const ucList = handoff.subgraph.useCases || [];
  if (ucList.length > maxUc && violations) {
    violations.push(
      `[${handoff.changeId}] Greenfield monolith detected: change bundles ${ucList.length} use cases (max ${maxUc}). Decompose into incremental SDD changes per Use Case.`
    );
  }
  const reqs = handoff.subgraph.requirements || [];
  const secReqs = handoff.subgraph.securityRequirements || [];
  const privReqs = handoff.subgraph.privacyRequirements || [];
  return [...reqs, ...secReqs, ...privReqs];
}

function collectTaskCoveredScope(tasks: TaskItem[]): Set<string> {
  const covered = new Set<string>();
  for (const t of tasks) {
    for (const c of t.implementsComponents || []) covered.add(c);
    for (const r of t.satisfiesRequirements || []) covered.add(r);
    for (const m of t.implementsContracts || []) covered.add(m);
  }
  return covered;
}

function hasExplicitScopeBindings(tasks: TaskItem[]): boolean {
  return tasks.some(
    (t) =>
      (t.implementsComponents && t.implementsComponents.length > 0) ||
      (t.satisfiesRequirements && t.satisfiesRequirements.length > 0) ||
      (t.implementsContracts && t.implementsContracts.length > 0)
  );
}

export function validateEscalationRounds(
  changeLabel: string,
  escalations: NonNullable<ReturnType<typeof loadProductHandoffSidecar>>['escalations'],
  violationsList: string[]
): void {
  if (!escalations || escalations.length === 0) return;
  let maxRound = 0;
  for (const item of escalations) {
    if (typeof item.round !== 'number' || !Number.isInteger(item.round) || item.round < 1) {
      violationsList.push(`[${changeLabel}] Invalid upstream escalation round (${String(item.round)}): must be integer >= 1.`);
      continue;
    }
    if (item.round > maxRound) maxRound = item.round;
  }
  const effectiveRounds = Math.max(maxRound, escalations.length);
  if (effectiveRounds > 2) {
    violationsList.push(
      `[${changeLabel}] Anti-Ping-Pong Escalation Cap exceeded: ${effectiveRounds} upstream escalation rounds (max 2). Escalate to Human Tech Lead / PO.`
    );
  }
}

export function auditHandoffEscalations(changeDir: string, tasks: TaskItem[], violationsList: string[]): void {
  const handoff = loadProductHandoffSidecar(changeDir);
  const escalations = handoff?.escalations;
  if (!Array.isArray(escalations) || escalations.length === 0) return;

  const changeLabel = handoff!.changeId || path.basename(changeDir);
  validateEscalationRounds(changeLabel, escalations, violationsList);

  const allCompleted = tasks.length > 0 && tasks.every((t) => String(t.status || '').toUpperCase() === 'COMPLETED');
  if (!allCompleted) return;

  for (const esc of escalations) {
    if (String(esc.status || '').toLowerCase() === 'open') {
      violationsList.push(
        `[${changeLabel}] Unresolved upstream escalation (${esc.target} round ${esc.round}) in handoff.yaml while all tasks are marked COMPLETED.`
      );
    }
  }
}

function auditDesignScopeForFile(
  file: string,
  tasks: TaskItem[],
  options: GovernanceOptions,
  unassignedList: string[],
  violationsList: string[]
): void {
  const changeDir = path.dirname(file);
  auditHandoffEscalations(changeDir, tasks, violationsList);
  const expectedItems = [
    ...extractDesignExpectedScope(changeDir),
    ...extractHandoffExpectedScope(changeDir, options.maxUseCasesPerChange, violationsList),
  ];
  const shouldEnforce = Boolean(options.enforceDesignCoverage || hasExplicitScopeBindings(tasks));
  if (!shouldEnforce || expectedItems.length === 0) return;

  const covered = collectTaskCoveredScope(tasks);
  for (const item of new Set(expectedItems)) {
    if (!covered.has(item)) {
      unassignedList.push(item);
      violationsList.push(`[${path.basename(changeDir)}] Unassigned design/handoff scope in tasks.md: missing task coverage for ${item}`);
    }
  }
}

function processTasksFile(
  file: string,
  rootDir: string,
  options: GovernanceOptions,
  acc: GovernanceAccumulator
): { tasksCount: number; unverifiedDelta: number } {
  const tasks = parseTasksFromFile(file);
  const relPath = path.relative(rootDir, file).replace(/\\/g, '/');
  let unverifiedDelta = 0;

  for (const t of tasks) {
    const { summary, violation, unverified } = evaluateTaskItem(t, relPath);
    if (violation) acc.violationsList.push(violation);
    if (unverified) unverifiedDelta++;
    updateGovernanceCounts(t, acc.modeCounts, acc.riskCounts);
    acc.taskSummaries.push(summary);
  }

  auditDesignScopeForFile(file, tasks, options, acc.unassignedDesignScope, acc.violationsList);
  return { tasksCount: tasks.length, unverifiedDelta };
}

function createInitialModeCounts(): Record<string, number> {
  return {
    AUTONOMOUS: 0,
    HUMAN_REVIEW_PLAN: 0,
    AMBIGUOUS: 0,
    HIGH_RISK_MANUAL: 0,
  };
}

function createInitialRiskCounts(): Record<string, number> {
  return {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    CRITICAL: 0,
  };
}

function assembleGovernanceResult(acc: GovernanceAccumulator, reportMarkdown: string): GovernanceResult {
  return {
    success: acc.violationsList.length === 0,
    totalTasks: acc.totalTasks,
    verifiedCount: acc.totalTasks - acc.unverifiedCount,
    unverifiedCount: acc.unverifiedCount,
    riskCounts: acc.riskCounts,
    modeCounts: acc.modeCounts,
    tasks: acc.taskSummaries,
    violations: acc.violationsList,
    unassignedDesignScope: acc.unassignedDesignScope,
    reportMarkdown,
  };
}

interface GovernanceAccumulator {
  totalTasks: number;
  unverifiedCount: number;
  taskSummaries: TaskSummary[];
  violationsList: string[];
  unassignedDesignScope: string[];
  modeCounts: Record<string, number>;
  riskCounts: Record<string, number>;
}

export function auditActiveHandoffsWithoutTasks(
  searchDir: string,
  auditedChangeDirs: Set<string>,
  violationsList: string[]
): void {
  const activeChangesDir = path.join(searchDir, 'specs', 'changes', 'active');
  if (!fs.existsSync(activeChangesDir)) return;
  try {
    for (const entry of fs.readdirSync(activeChangesDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const changeDir = path.join(activeChangesDir, entry.name);
      if (!auditedChangeDirs.has(changeDir)) {
        auditHandoffEscalations(changeDir, [], violationsList);
      }
    }
  } catch {
    // Ignore unreadable directories
  }
}

function collectAllTasksData(taskFiles: string[], rootDir: string, options: GovernanceOptions): GovernanceAccumulator {
  const acc: GovernanceAccumulator = {
    totalTasks: 0,
    unverifiedCount: 0,
    taskSummaries: [],
    violationsList: [],
    unassignedDesignScope: [],
    modeCounts: createInitialModeCounts(),
    riskCounts: createInitialRiskCounts(),
  };
  const auditedChangeDirs = new Set<string>();
  for (const file of taskFiles) {
    auditedChangeDirs.add(path.dirname(file));
    const delta = processTasksFile(file, rootDir, options, acc);
    acc.totalTasks += delta.tasksCount;
    acc.unverifiedCount += delta.unverifiedDelta;
  }
  auditActiveHandoffsWithoutTasks(options.specsDir || rootDir, auditedChangeDirs, acc.violationsList);
  return acc;
}

export function verifyTasksGovernance(options: GovernanceOptions = {}): GovernanceResult {
  const rootDir = options.rootDir || process.cwd();
  const searchDir = options.specsDir || rootDir;
  const data = collectAllTasksData(walkTaskFiles(searchDir), rootDir, options);

  const reportMarkdown = generateGovernanceReportMarkdown(
    data.taskSummaries,
    data.violationsList.length,
    data.modeCounts,
    data.totalTasks
  );

  return assembleGovernanceResult(data, reportMarkdown);
}

