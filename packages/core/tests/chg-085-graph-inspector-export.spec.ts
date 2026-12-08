/**
 * RED Tests for TSK-085-02:
 * PDaC v0.3 Graph (TERM/LC/SB/CON), Dashboard Template XSS Escaping, Inspector, Traceability, TaskContextPacker & Bilingual Export
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  buildGraphElements,
  DefaultTaskContextPacker,
  generateDashboardReport,
  inspectElement,
  verifyTraceability,
} from '../src/index.js';

describe('CHG-085 TSK-085-02: Graph, Dashboard XSS, Inspector, Traceability, Context Packer & Bilingual Export', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-085-graph-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/uc-001.md'),
      '---\nid: UC-001\ntype: use-case\ntitle: UC 001\nstatus: active\nactor: ACT-USER\ngoal: Test\n---\n# UC-001\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/term-001.md'),
      '---\nid: TERM-001\ntype: domain-term\ntitle: "</script><img src=x onerror=alert(1)>"\nstatus: active\n---\n## Definición\nTérmino de prueba.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-001.md'),
      '---\nid: LC-001\ntype: domain-lifecycle\ntitle: LC 001\nstatus: active\nsubject: TERM-001\nstates:\n  - id: DRAFT\n    initial: true\ntransitions: []\n---\n# LC-001\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-001.md'),
      '---\nid: SB-001\ntype: structured-behaviour\ntitle: SB 001\nstatus: active\nillustrates: FR-001\ngiven:\n  - a\nwhen: b\nthen:\n  - c\n---\n# SB-001\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/con-001.md'),
      '---\nid: CON-001\ntype: constraint\ntitle: Con 001\nstatus: active\nderived-from:\n  - UC-001\n---\n## Rule\nMust hold.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/fr-001.md'),
      '---\nid: FR-001\ntype: functional-requirement\ntitle: FR 001\nstatus: active\nderived-from:\n  - UC-001\nuses-terms:\n  - TERM-001\nverification:\n  - scenario-ref: SB-001\n---\n## Requisito\nDebe funcionar correctamente.\n',
      'utf-8'
    );
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('buildGraphElements includes TERM, LC, SB, and CON nodes and semantic edges', async () => {
    const graph = await buildGraphElements(tmpDir);
    const nodes = graph.elements.filter((el) => 'label' in el.data).map((el) => el.data as { id: string; type: string });
    const nodeMap = new Map(nodes.map((n) => [n.id, n.type]));
    expect(nodeMap.get('TERM-001')).toBe('domain-term');
    expect(nodeMap.get('LC-001')).toBe('domain-lifecycle');
    expect(nodeMap.get('SB-001')).toBe('structured-behaviour');
    expect(nodeMap.get('CON-001')).toBe('constraint');
  });

  it('dashboard-template.ts escapes data.id/title/status/paths in showNodeDetails via escHtml', () => {
    const tplPath = path.resolve(__dirname, '../src/reporters/dashboard-template.ts');
    const tpl = fs.readFileSync(tplPath, 'utf-8');
    expect(tpl).toContain('escHtml(data.id)');
    expect(tpl).toContain('escHtml(data.status');
    expect(tpl).toContain('domain-term');
    expect(tpl).toContain('structured-behaviour');
  });

  it('generateDashboardReport neutralizes raw </script> in TERM titles', async () => {
    const outPath = path.join(tmpDir, 'reports/dashboard.html');
    await generateDashboardReport({ rootDir: tmpDir, outputPath: outPath });
    const html = fs.readFileSync(outPath, 'utf-8');
    expect(html).toContain('TERM-001');
    expect(html).not.toContain('</script><img src=x onerror=alert(1)>');
  });

  it('inspectElement & verifyTraceability resolve TERM, LC, SB, CON and bilingual headings', async () => {
    fs.mkdirSync(path.join(tmpDir, 'specs/architecture'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/architecture/cmp-001.md'),
      '---\nid: CMP-001\ntype: component\ntitle: CMP 001\nstatus: active\nimplements:\n  - FR-001\n  - CON-001\n---\n# CMP-001\n',
      'utf-8'
    );
    fs.mkdirSync(path.join(tmpDir, 'tests/features'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'tests/features/fr-001.feature'),
      '@FR-001 @CON-001\nFeature: FR 001\n  Scenario: Nominal\n    Given a\n    When b\n    Then c\n',
      'utf-8'
    );

    const res = await inspectElement('FR-001', { rootDir: tmpDir });
    expect(res.found).toBe(true);
    expect(JSON.stringify(res)).toContain('Debe funcionar correctamente.');

    const trace = await verifyTraceability({ rootDir: tmpDir });
    const frRow = trace.rows.find((r) => r.id === 'FR-001');
    expect(frRow?.productStatus).toBe('COMPLIANT');
    expect(trace.success).toBe(true);
  });

  it('DefaultTaskContextPacker indexes specs/product PDaC v0.3 artifacts', async () => {
    const chgDir = path.join(tmpDir, 'specs/changes/active/chg-001');
    fs.mkdirSync(chgDir, { recursive: true });
    fs.writeFileSync(
      path.join(chgDir, 'tasks.md'),
      '---\nid: TSK-PLAN-CHG-001\ntype: task-plan\nchange-id: CHG-001\ntitle: Tasks\ntasks:\n  - id: TSK-001\n    title: T\n    status: PENDING\n    satisfies-requirements:\n      - FR-001\n---\n',
      'utf-8'
    );
    const packer = new DefaultTaskContextPacker();
    const pack = await packer.pack(tmpDir, 'TSK-001');
    expect(pack.specs.some((s) => s.id === 'FR-001')).toBe(true);
  });

  it('exportActiveRequirements supports Spanish/English headings and emits relative POSIX links (no file:///)', () => {
    const repoRoot = path.resolve(__dirname, '../../..');
    const scriptPath = path.join(repoRoot, 'scripts/export-active-requirements.ts');
    const tsxCli = path.join(repoRoot, 'node_modules/tsx/dist/cli.mjs');
    const outPath = path.join(tmpDir, 'reports/ACTIVE_REQUIREMENTS.md');
    execFileSync(process.execPath, [tsxCli, scriptPath, '--out', outPath], { cwd: tmpDir, encoding: 'utf-8' });
    const md = fs.readFileSync(outPath, 'utf-8');
    expect(md).toContain('Debe funcionar correctamente.');
    expect(md).toContain('Término de prueba.');
    expect(md).not.toContain('file:///');
    expect(md).toContain('(specs/product/fr-001.md)');
  });
});
