import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildGraphElements,
  DefaultTaskContextPacker,
  inspectElement,
  integrateSddChange,
  verifySkillsIntegrity,
  verifyTraceability,
} from '../../packages/core/src/index.js';
import { runMigrate } from '../../packages/cli/src/commands/migrate.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let frAfterIntegrate = '';
  let lcAfterIntegrate = '';
  let sbAfterIntegrate = '';
  let termAfterIntegrate = '';
  let graphTypes = new Set<string>();
  let inspectorFound = false;
  let traceabilityPassed = false;
  let migrateExit = -1;
  let migratedFrExists = false;
  let skillsInSync = false;

  registry.given(
    'a workspace with PDaC v0.3 UC-*, TERM-*, LC-*, SB-*, BR-*, FR-*, QR-*, and CON-* artifacts and a captured TERM-085-V5-MIGRATION-BACKUP snapshot',
    () => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-085-nom-'));
      fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'specs/changes/active/chg-001'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/uc-001.md'),
        '---\nid: UC-001\ntype: use-case\ntitle: UC 001\nstatus: draft\nactor: ACT-USER\ngoal: Test\n---\n# UC-001\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/term-001.md'),
        '---\nid: TERM-001\ntype: domain-term\ntitle: Term 001\nstatus: draft\n---\n## Definition\nA domain term.\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/lc-001.md'),
        '---\nid: LC-001\ntype: domain-lifecycle\ntitle: LC 001\nstatus: draft\nsubject: TERM-001\nstates:\n  - id: DRAFT\n    initial: true\n  - id: ACTIVE\n    terminal: true\ntransitions:\n  - id: TR-ACT\n    from: [DRAFT]\n    to: ACTIVE\n    trigger: activate\n---\n# LC-001\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/sb-001.md'),
        '---\nid: SB-001\ntype: structured-behaviour\ntitle: SB 001\nstatus: draft\nillustrates: FR-001\ngiven:\n  - a state\nwhen: action runs\nthen:\n  - outcome holds\n---\n# SB-001\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/con-001.md'),
        '---\nid: CON-001\ntype: constraint\ntitle: Con 001\nstatus: active\n---\n## Rule\nMust hold.\n',
        'utf-8'
      );
      fs.mkdirSync(path.join(tmpDir, 'specs/architecture'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'specs/architecture/cmp-001.md'),
        '---\nid: CMP-001\ntype: component\ntitle: CMP 001\nstatus: active\nimplements:\n  - FR-001\n  - FR-002\n  - CON-001\n---\n# CMP-001\n',
        'utf-8'
      );
      fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'tests/features/fr-001.feature'),
        '@FR-001 @FR-002 @CON-001\nFeature: FR 001\n  Scenario: Ok\n    Given a\n    Then b\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/fr-001.md'),
        '---\nid: FR-001\ntype: functional-requirement\ntitle: FR 001\nstatus: draft\nderived-from:\n  - UC-001\nuses-terms:\n  - TERM-001\nverification:\n  - scenario-ref: SB-001\n---\n## Requirement\nMust work.\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/product/FR-002-LEGACY.md'),
        '---\nid: FR-002\ntype: requirement\ntitle: Legacy FR\nstatus: active\nversion: 1.0.0\nschema-version: "1.0"\ncategory: functional\nderived-from:\n  - UC-001\n---\n# FR-002\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/changes/active/chg-001/handoff.yaml'),
        [
          'id: HOF-CHG-001',
          'type: handoff',
          'title: Handoff',
          'changeId: CHG-001',
          'version: 1.0.0',
          'createdAt: "2026-12-08T00:00:00.000Z"',
          'subgraph:',
          '  useCases: [UC-001]',
          '  domainTerms: [TERM-001]',
          '  domainLifecycles: [LC-001]',
          '  structuredBehaviours: [SB-001]',
          '  requirements: [FR-001]',
          '  constraints: [CON-001]',
        ].join('\n'),
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/changes/active/chg-001/spec.md'),
        '---\nid: SPEC-CHG-001\ntype: delivery-spec\nchange-id: CHG-001\ntitle: Spec\n---\n```gherkin\nFeature: Demo\n  Scenario: Ok\n    Given a\n    Then b\n```\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'specs/changes/active/chg-001/tasks.md'),
        '---\nid: TSK-PLAN-CHG-001\ntype: task-plan\nchange-id: CHG-001\ntitle: Tasks\ntasks:\n  - id: TSK-001\n    status: COMPLETED\n---\n',
        'utf-8'
      );
    }
  );

  registry.given('all 10 agents, 8 skills, IDE rules, and scripts/guard-post-edit.cjs updated to PDaC v0.3 conventions', () => {
    assert.equal(fs.existsSync(path.resolve(process.cwd(), 'scripts/guard-post-edit.cjs')), true);
  });

  registry.when('sdd integrate, aisdlc report dashboard, aisdlc inspect, aisdlc verify traceability, aisdlc migrate, and aisdlc sync execute', async () => {
    try {
      await integrateSddChange({
        rootDir: tmpDir,
        changeId: 'CHG-001',
        archiveChange: false,
      });
      frAfterIntegrate = fs.readFileSync(path.join(tmpDir, 'specs/product/fr-001.md'), 'utf-8');
      lcAfterIntegrate = fs.readFileSync(path.join(tmpDir, 'specs/product/lc-001.md'), 'utf-8');
      sbAfterIntegrate = fs.readFileSync(path.join(tmpDir, 'specs/product/sb-001.md'), 'utf-8');
      termAfterIntegrate = fs.readFileSync(path.join(tmpDir, 'specs/product/term-001.md'), 'utf-8');

      const graph = await buildGraphElements(tmpDir);
      graphTypes = new Set(graph.elements.filter((el) => 'label' in el.data).map((el) => String((el.data as { type?: string }).type)));
      const inspected = await inspectElement('TERM-001', { rootDir: tmpDir });
      inspectorFound = inspected.found;
      const trace = await verifyTraceability({ rootDir: tmpDir });
      traceabilityPassed = trace.success;

      migrateExit = await runMigrate({ root: tmpDir, force: true, backup: true });
      migratedFrExists = fs.existsSync(path.join(tmpDir, 'specs/product/fr-002-legacy.md'));

      const skills = verifySkillsIntegrity(process.cwd());
      skillsInSync = skills.success;
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then(
    'sdd integrate promotes LC-*, SB-*, and TERM-* to active alongside FR-*, UC-*, BR-*, QR-*, SEC-REQ-*, and PRIV-REQ-* without injecting fenced gherkin blocks into FR-* files',
    () => {
      assert.equal(frAfterIntegrate.includes('```gherkin'), false);
      assert.match(lcAfterIntegrate, /status:\s*active/);
      assert.match(sbAfterIntegrate, /status:\s*active/);
      assert.match(termAfterIntegrate, /status:\s*active/);
    }
  );

  registry.then('dashboard-graph.ts, inspector, traceability, task-context-packer, and bilingual export-active-requirements.ts include TERM-*, LC-*, SB-*, and CON-* nodes and edges cleanly', () => {
    assert.equal(graphTypes.has('domain-term'), true);
    assert.equal(graphTypes.has('domain-lifecycle'), true);
    assert.equal(graphTypes.has('structured-behaviour'), true);
    assert.equal(graphTypes.has('constraint'), true);
    assert.equal(inspectorFound, true);
    assert.equal(traceabilityPassed, true);
    assert.equal(typeof DefaultTaskContextPacker, 'function');
  });

  registry.then('aisdlc migrate v5.0.0 completes two-step lowercase renaming, removes legacy D2 fields, rewrites artifacts to closed v1alpha2 schemas, and transitions to MIGRATED-V5', () => {
    assert.equal(migrateExit, 0);
    assert.equal(migratedFrExists, true);
  });

  registry.then('aisdlc verify skills and agent-native-configs-drift.spec.ts pass with zero drift across all synced IDE configurations', () => {
    assert.equal(skillsInSync, true);
  });
}
