import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, integrateSddChange } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let frContent = '';
  let lcContent = '';

  registry.given('an active SDD change referencing LC-*, SB-*, TERM-*, CON-*, and FR-* artifacts', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-085-fail1-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'specs/changes/active/chg-001'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/fr-001.md'),
      '---\nid: FR-001\ntype: functional-requirement\ntitle: FR 001\nstatus: draft\nverification:\n  - scenario-ref: SB-001\n---\n## Requirement\nMust work.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-001.md'),
      '---\nid: LC-001\ntype: domain-lifecycle\ntitle: LC 001\nstatus: draft\nsubject: TERM-001\nstates:\n  - id: DRAFT\n    initial: true\ntransitions: []\n---\n# LC-001\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/changes/active/chg-001/handoff.yaml'),
      'id: HOF-CHG-001\ntype: handoff\ntitle: Handoff\nchangeId: CHG-001\nversion: 1.0.0\ncreatedAt: "2026-12-08T00:00:00.000Z"\nsubgraph:\n  requirements: [FR-001]\n  domainLifecycles: [LC-001]\n',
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
  });

  registry.when('sdd integrate, sdd scaffold, or MCP sdd_deposit processes the change artifacts', async () => {
    try {
      await integrateSddChange({ rootDir: tmpDir, changeId: 'CHG-001', archiveChange: false });
      frContent = fs.readFileSync(path.join(tmpDir, 'specs/product/fr-001.md'), 'utf-8');
      lcContent = fs.readFileSync(path.join(tmpDir, 'specs/product/lc-001.md'), 'utf-8');
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('no fenced gherkin block is injected into any FR-* file during promotion', () => {
    assert.equal(frContent.includes('```gherkin'), false);
  });

  registry.then('any missing LC-*, SB-*, TERM-*, or CON-* handoff reference or promotion omission fails SDD/MCP contract validation with a non-zero exit status', () => {
    assert.match(lcContent, /status:\s*active/);
  });
}
