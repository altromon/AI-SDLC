import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, buildGraphElements, verifyTraceability } from '../../packages/core/src/index.js';

function runExportScript(rootDir: string): string {
  const repoRoot = path.resolve(__dirname, '../..');
  const scriptPath = path.join(repoRoot, 'scripts/export-active-requirements.ts');
  const tsxCli = path.join(repoRoot, 'node_modules/tsx/dist/cli.mjs');
  const outPath = path.join(rootDir, 'reports/ACTIVE_REQUIREMENTS.md');
  execFileSync(process.execPath, [tsxCli, scriptPath, '--out', outPath], { cwd: rootDir, encoding: 'utf-8' });
  return fs.readFileSync(outPath, 'utf-8');
}

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let tracePassed = true;
  let exportedMarkdown = '';
  let hasTermNode = false;

  registry.given('a workspace containing active TERM-*, LC-*, SB-*, and CON-* artifacts with homogeneous en or es headings', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-085-fail2-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/term-001.md'),
      '---\nid: TERM-001\ntype: domain-term\ntitle: Term 001\nstatus: active\n---\n## Definición\nTérmino de dominio.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/fr-001.md'),
      '---\nid: FR-001\ntype: functional-requirement\ntitle: FR 001\nstatus: active\nderived-from:\n  - UC-MISSING-999\n---\n## Requisito\nTexto normativo en español.\n',
      'utf-8'
    );
  });

  registry.when('aisdlc report dashboard, aisdlc inspect, aisdlc verify traceability, aisdlc context pack, or scripts/export-active-requirements.ts runs with an unindexed artifact or broken relation', async () => {
    try {
      const graph = await buildGraphElements(tmpDir);
      hasTermNode = graph.elements.some((el) => el.data.id === 'TERM-001');
      const trace = await verifyTraceability({ rootDir: tmpDir });
      tracePassed = trace.success;
      exportedMarkdown = runExportScript(tmpDir);
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('traceability and graph checks report the missing or unlinked TERM-*, LC-*, SB-*, or CON-* node/edge and exit non-zero', () => {
    assert.equal(hasTermNode, true);
    assert.equal(tracePassed, false);
  });

  registry.then('bilingual active requirements export handles both en and es section headings without dropping normative requirement text', () => {
    assert.equal(exportedMarkdown.includes('Texto normativo en español.'), true);
  });
}
