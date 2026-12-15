/**
 * RED Unit/Integration Tests for TSK-085-01:
 * SDD Integration, Scaffolding, Handoff Schema & Canonical ID Validation (PDaC v0.3)
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as core from '../src/index.js';
import { integrateSddChange, scaffoldSddChange, validateCanonicalArtifactId } from '../src/index.js';
import { syncGherkinIfApplicable } from '../src/adapters/sdd/integration.js';
import { buildMissingDraftFrontmatter } from '../src/adapters/sdd/scaffold.js';

describe('CHG-085 TSK-085-01: SDD Integration, Scaffold & Handoff Schema (PDaC v0.3)', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-085-sdd-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'specs/changes/active'), { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('schemas/sdd/handoff.schema.json defines domainLifecycles, structuredBehaviours, domainTerms, and constraints in subgraph', () => {
    const schemaPath = path.resolve(__dirname, '../../../schemas/sdd/handoff.schema.json');
    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf-8'));
    const subgraphProps = schema.properties?.subgraph?.properties ?? {};
    expect(subgraphProps).toHaveProperty('domainLifecycles');
    expect(subgraphProps).toHaveProperty('structuredBehaviours');
    expect(subgraphProps).toHaveProperty('domainTerms');
    expect(subgraphProps).toHaveProperty('constraints');
  });

  it('exports validateCanonicalArtifactId and rejects traversal/newline YAML injection fail-closed', () => {
    const validateFn = (core as Record<string, unknown>).validateCanonicalArtifactId as ((id: string) => void) | undefined;
    expect(typeof validateFn).toBe('function');
    expect(() => validateFn!('FR-085-01')).not.toThrow();
    expect(() => validateFn!('LC-085-PDAC')).not.toThrow();
    expect(() => validateFn!('../FR-001')).toThrow();
    expect(() => validateFn!('FR-001\nstatus: active')).toThrow();
  });

  it('integrateSddChange promotes LC, SB, TERM, CON, BR to active and NEVER injects fenced gherkin into FR-*', async () => {
    const chgDir = path.join(tmpDir, 'specs/changes/active/chg-001');
    fs.mkdirSync(chgDir, { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/fr-001.md'),
      '---\nid: FR-001\ntype: functional-requirement\ntitle: FR 001\nstatus: draft\nverification:\n  - scenario-ref: SB-001\n---\n## Requirement\nFR body.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-001.md'),
      '---\nid: LC-001\ntype: domain-lifecycle\ntitle: LC 001\nstatus: draft\nsubject: TERM-001\nstates:\n  - id: DRAFT\n    initial: true\ntransitions: []\n---\n# LC-001\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-001.md'),
      '---\nid: SB-001\ntype: structured-behaviour\ntitle: SB 001\nstatus: draft\nillustrates: FR-001\ngiven:\n  - a\nwhen: b\nthen:\n  - c\n---\n# SB-001\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/term-001.md'),
      '---\nid: TERM-001\ntype: domain-term\ntitle: Term 001\nstatus: draft\n---\n## Definition\nDef.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/con-001.md'),
      '---\nid: CON-001\ntype: constraint\ntitle: Con 001\nstatus: draft\n---\n## Rule\nRule.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/br-001.md'),
      '---\nid: BR-001\ntype: business-rule\ntitle: BR 001\nstatus: draft\n---\n## Rule\nBR.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(chgDir, 'handoff.yaml'),
      [
        'id: HOF-CHG-001',
        'type: handoff',
        'title: Handoff',
        'changeId: CHG-001',
        'version: 1.0.0',
        'createdAt: "2026-12-08T00:00:00.000Z"',
        'subgraph:',
        '  requirements: [FR-001]',
        '  domainLifecycles: [LC-001]',
        '  structuredBehaviours: [SB-001]',
        '  domainTerms: [TERM-001]',
        '  constraints: [CON-001]',
        '  businessRules: [BR-001]',
      ].join('\n'),
      'utf-8'
    );
    fs.writeFileSync(
      path.join(chgDir, 'spec.md'),
      '---\nid: SPEC-CHG-001\ntype: delivery-spec\nchange-id: CHG-001\ntitle: Spec\n---\n```gherkin\nFeature: Demo\n  Scenario: Ok\n    Given a\n    Then b\n```\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(chgDir, 'tasks.md'),
      '---\nid: TSK-PLAN-CHG-001\ntype: task-plan\nchange-id: CHG-001\ntitle: Tasks\ntasks:\n  - id: TSK-001\n    status: COMPLETED\n---\n',
      'utf-8'
    );

    await integrateSddChange({ rootDir: tmpDir, changeId: 'CHG-001', archiveChange: false });

    const frText = fs.readFileSync(path.join(tmpDir, 'specs/product/fr-001.md'), 'utf-8');
    expect(frText).not.toContain('```gherkin');
    expect(frText).not.toContain('Historial de Revisiones');
    expect(fs.readFileSync(path.join(tmpDir, 'specs/product/lc-001.md'), 'utf-8')).toMatch(/status:\s*active/);
    expect(fs.readFileSync(path.join(tmpDir, 'specs/product/sb-001.md'), 'utf-8')).toMatch(/status:\s*active/);
    expect(fs.readFileSync(path.join(tmpDir, 'specs/product/term-001.md'), 'utf-8')).toMatch(/status:\s*active/);
    expect(fs.readFileSync(path.join(tmpDir, 'specs/product/con-001.md'), 'utf-8')).toMatch(/status:\s*active/);
    expect(fs.readFileSync(path.join(tmpDir, 'specs/product/br-001.md'), 'utf-8')).toMatch(/status:\s*active/);
  });

  it('scaffoldSddChange emits closed v1alpha2 lowercase FR with verification array and zero D2 keys', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/uc-001-demo.md'),
      '---\nid: UC-001-DEMO\ntype: use-case\ntitle: Demo UC\nstatus: active\nactor: ACT-USER\ngoal: Test\n---\n# UC\n',
      'utf-8'
    );

    await scaffoldSddChange({
      rootDir: tmpDir,
      name: 'Greenfield Scaffold Test',
      profile: 'minor',
    });

    const productFiles = fs.readdirSync(path.join(tmpDir, 'specs/product'));
    const frFile = productFiles.find((f) => f.startsWith('fr-') && f.endsWith('.md'));
    expect(frFile).toBeDefined();
    expect(frFile).toBe(frFile!.toLowerCase());
    const frContent = fs.readFileSync(path.join(tmpDir, 'specs/product', frFile!), 'utf-8');
    expect(frContent).toContain('type: functional-requirement');
    expect(frContent).toContain('verification:');
    expect(frContent).not.toContain('schema-version:');
    expect(frContent).not.toContain('```gherkin');
  });

  it('unit tests validateCanonicalArtifactId, syncGherkinIfApplicable, and buildMissingDraftFrontmatter', () => {
    expect(() => validateCanonicalArtifactId('SB-085-01')).not.toThrow();
    expect(() => validateCanonicalArtifactId('../evil')).toThrow();

    const noGherkin = syncGherkinIfApplicable(
      'body',
      { specBody: '', proposalScope: '', gherkinBlocks: ['Feature: X\n  Scenario: Y\n    Given a\n    Then b'] },
      'FR-001',
      1,
      true
    );
    expect(noGherkin.changed).toBe(false);

    const qrFm = buildMissingDraftFrontmatter('QR-001', 'quality-requirement', 'Reliability');
    expect(qrFm['quality-attribute']).toBe('reliability');
    expect(qrFm['applies-to']).toEqual(['UC-001']);
    expect(Array.isArray(qrFm.verification)).toBe(true);
  });
});
