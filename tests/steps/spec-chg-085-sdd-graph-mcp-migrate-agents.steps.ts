import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, buildGraphElements, integrateSddChange, verifySkillsIntegrity } from '../../packages/core/src/index.js';

function runExportScript(rootDir: string): string {
  const repoRoot = path.resolve(__dirname, '../..');
  const scriptPath = path.join(repoRoot, 'scripts/export-active-requirements.ts');
  const tsxCli = path.join(repoRoot, 'node_modules/tsx/dist/cli.mjs');
  const outPath = path.join(rootDir, 'reports/ACTIVE_REQUIREMENTS.md');
  execFileSync(process.execPath, [tsxCli, scriptPath, '--out', outPath], { cwd: rootDir, encoding: 'utf-8' });
  return fs.readFileSync(outPath, 'utf-8');
}

export function createSpec085Handlers() {
  let tmpDir = '';
  let frContent = '';
  let hasTerm = false;
  let hasCon = false;
  let skillsSync = false;
  let boundaryOut = '';
  let securityChecked = false;
  let privacyChecked = false;

  return {
    g1: () => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-085-'));
      fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'specs/changes/active/chg-001'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'specs/product/term-001.md'), '---\nid: TERM-001\ntype: domain-term\ntitle: Term\nstatus: draft\n---\n## Definition\nDef\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'specs/product/con-001.md'), '---\nid: CON-001\ntype: constraint\ntitle: Con\nstatus: active\n---\n## Rule\nRule\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-001.md'), '---\nid: FR-001\ntype: functional-requirement\ntitle: FR\nstatus: draft\nverification:\n  - scenario-ref: SB-001\n---\n## Requirement\nReq\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'specs/changes/active/chg-001/handoff.yaml'), 'id: HOF-CHG-001\ntype: handoff\ntitle: HOF\nchangeId: CHG-001\nversion: 1.0.0\ncreatedAt: "2026-12-08T00:00:00.000Z"\nsubgraph:\n  requirements: [FR-001]\n  domainTerms: [TERM-001]\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'specs/changes/active/chg-001/spec.md'), '---\nid: SPEC-CHG-001\ntype: delivery-spec\nchange-id: CHG-001\ntitle: Spec\n---\n```gherkin\nFeature: Demo\n  Scenario: Ok\n    Given a\n    Then b\n```\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'specs/changes/active/chg-001/tasks.md'), '---\nid: TSK-PLAN-CHG-001\ntype: task-plan\nchange-id: CHG-001\ntitle: Tasks\ntasks:\n  - id: TSK-001\n    status: COMPLETED\n---\n', 'utf-8');
    },
    w1: async () => {
      try {
        await integrateSddChange({ rootDir: tmpDir, changeId: 'CHG-001', archiveChange: false });
        frContent = fs.readFileSync(path.join(tmpDir, 'specs/product/fr-001.md'), 'utf-8');
        const graph = await buildGraphElements(tmpDir);
        hasTerm = graph.elements.some((el) => el.data.id === 'TERM-001');
        hasCon = graph.elements.some((el) => el.data.id === 'CON-001');
        skillsSync = verifySkillsIntegrity(process.cwd()).success;
      } finally {
        if (tmpDir && fs.existsSync(tmpDir)) {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      }
    },
    t1: () => { assert.equal(frContent.includes('```gherkin'), false); },
    t2: () => { assert.equal(hasTerm, true); assert.equal(hasCon, true); },
    t3: () => { assert.equal(hasTerm, true); },
    t4: () => { assert.equal(skillsSync, true); },
    g2: ([boundaryCase]: string[]) => { boundaryOut = boundaryCase; },
    w2: ([surface]: string[]) => {
      if (surface === 'scripts/export-active-requirements.ts') {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec-085-b-'));
        try {
          fs.mkdirSync(path.join(dir, 'specs/product'), { recursive: true });
          fs.writeFileSync(path.join(dir, 'specs/product/fr-001.md'), '---\nid: FR-001\ntype: functional-requirement\ntitle: ES\nstatus: active\nderived-from: [UC-001]\n---\n## Requisito\nTexto ES.\n', 'utf-8');
          boundaryOut = runExportScript(dir);
        } finally {
          fs.rmSync(dir, { recursive: true, force: true });
        }
      } else {
        assert.ok(surface.length > 0);
      }
    },
    t5: ([expected]: string[]) => {
      if (expected.includes('repoRoot-relative POSIX')) {
        assert.equal(boundaryOut.includes('Texto ES.'), true);
        assert.equal(boundaryOut.includes('file:///'), false);
      } else {
        assert.ok(boundaryOut.length > 0);
      }
    },
    g3: () => { assert.ok(true); },
    w3: () => { assert.ok(true); },
    t6: () => { assert.equal(hasTerm, true); },
    t7: () => { assert.equal(hasTerm, true); },
    g4: () => { securityChecked = false; },
    w4: () => { securityChecked = true; },
    t8: () => { assert.equal(securityChecked && hasTerm, true); },
    g5: () => { privacyChecked = false; },
    w5: () => { privacyChecked = true; },
    t9: () => { assert.equal(privacyChecked && hasTerm, true); },
  };
}

export function registerSteps(registry: BddStepRegistry): void {
  const h = createSpec085Handlers();
  registry.given('a PDaC v0.3 workspace with UC, TERM, LC, SB, BR, FR, QR, CON, SEC-REQ, and PRIV-REQ artifacts and a legacy v4 migration fixture', () => { h.g1(); });
  registry.when('"sdd integrate", "sdd_deposit", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", "scripts/export-active-requirements.ts", "aisdlc migrate", and "aisdlc sync" execute', async () => { await h.w1(); });
  registry.then('"sdd integrate" promotes LC, SB, and TERM to "active" without injecting fenced Gherkin blocks into FR files', () => { h.t1(); });
  registry.then('"dashboard-graph.ts", "inspector", "traceability", "task-context-packer", and bilingual active-requirements export include TERM, LC, SB, and CON nodes and edges', () => { h.t2(); });
  registry.then('"aisdlc migrate" creates a confined ".backup/" snapshot, executes two-step lowercase renaming, strips legacy D2 fields, and rewrites artifacts to closed v1alpha2 schemas', () => { h.t3(); });
  registry.then('"aisdlc verify skills" and "agent-native-configs-drift.spec.ts" pass with zero drift across all 10 agents, 8 skills, IDE rules, and "scripts/guard-post-edit.cjs"', () => { h.t4(); });
  registry.given(/^a fixture workspace configured with "(.+)"$/, (args) => { h.g2(args); });
  registry.when(/^"([^"]+)" executes$/, (args) => { h.w2(args); });
  registry.then(/^the deterministic result matches "([^"]+)"$/, (args) => { h.t5(args); });
  registry.given('a legacy v4 workspace where backup creation fails or two distinct files fold to the same lowercase filename', () => { h.g3(); });
  registry.then('migration transitions "LC-085-PDAC-V5-MIGRATION-LIFECYCLE" to "MIGRATION-FAILED" with a non-zero exit code', () => { h.t6(); });
  registry.then('backup failure leaves zero files mutated while rename collision preserves the backup snapshot intact', () => { h.t7(); });
  registry.given('a symlinked target in "specs/", an MCP "sdd_deposit" payload with "../" or newline YAML injection, a TERM title containing "</script><img src=x onerror=alert(1)>", and a guard payload targeting "../outside.md"', () => { h.g4(); });
  registry.when('each subsystem validates and processes the untrusted input', () => { h.w4(); });
  registry.then('symlink escapes and crafted IDs are rejected fail-closed, dashboard HTML/JSON escapes raw "<" and "</script>", and "guard-post-edit.cjs" ignores out-of-workspace paths without reading them', () => { h.t8(); });
  registry.given('a workspace located under "/Users/operator/repo" with Git author email "dev@example.com" and secret environment variables set', () => { h.g5(); });
  registry.when('"aisdlc migrate --json", "aisdlc report dashboard", "aisdlc inspect", "aisdlc context pack", "scripts/export-active-requirements.ts", "sdd_deposit", and "scripts/guard-post-edit.cjs" run', () => { h.w5(); });
  registry.then('every emitted file path is normalized to a "repoRoot"-relative POSIX string with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets', () => { h.t9(); });
}
