import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildVerificationEvidence,
  contentDigestFile,
  verifyVerificationEvidenceFile,
  writeVerificationEvidence,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let diags: Array<{ code: string }> = [];
  let writtenDoc: Record<string, unknown> | null = null;

  registry.given('BDD scenarios execute via "bdd-runner.ts" against current product specifications', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-03-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-ok.md'), '---\nid: FR-OK\ntype: functional-requirement\n---\n', 'utf-8');
  });

  registry.when('"reports/verification-evidence.json" is written and "aisdlc verify testing" runs', () => {
    try {
      const digest = contentDigestFile(path.join(tmpDir, 'specs/product/fr-ok.md'));
      const doc = buildVerificationEvidence({
        rootDir: tmpDir,
        results: [{ 'test-id': 'BDD-FR-OK', level: 'integration', outcome: 'passed', citations: [{ id: 'FR-OK', digest }] }],
      });
      const out = writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
      writtenDoc = JSON.parse(fs.readFileSync(out, 'utf-8')) as Record<string, unknown>;
      diags = verifyVerificationEvidenceFile(tmpDir);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('the evidence file conforms to "pdac-verification-evidence/v1alpha1"', () => {
    assert.equal(writtenDoc?.format, 'pdac-verification-evidence/v1alpha1');
  });

  registry.then('all citation digests match current raw-LF SHA-256 artifact digests with zero "AISDLC006" or "PRODUCT080"-"PRODUCT081" errors', () => {
    assert.equal(diags.length, 0);
  });

  registry.given(/^"reports\/verification-evidence\.json" has condition "([^"]+)"$/, ([cond]) => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-03-cond-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'schemas/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'reports'), { recursive: true });
    fs.copyFileSync(
      path.resolve(process.cwd(), 'schemas/product/verification-evidence.schema.json'),
      path.join(tmpDir, 'schemas/product/verification-evidence.schema.json')
    );
    const specFile = path.join(tmpDir, 'specs/product/fr-c.md');
    fs.writeFileSync(specFile, '---\nid: FR-C\ntype: functional-requirement\n---\n', 'utf-8');
    if (cond.includes('missing from reports/')) return;
    if (cond.includes('invalid format')) {
      fs.writeFileSync(path.join(tmpDir, 'reports/verification-evidence.json'), JSON.stringify({ format: 'bad' }), 'utf-8');
      return;
    }
    const digest = cond.includes('stale') ? `sha256:${'b'.repeat(64)}` : contentDigestFile(specFile);
    const id = cond.includes('disallowed target') ? 'UC-DEMO' : 'FR-C';
    if (cond.includes('disallowed target')) {
      const ucFile = path.join(tmpDir, 'specs/product/uc-demo.md');
      fs.writeFileSync(ucFile, '---\nid: UC-DEMO\ntype: use-case\n---\n', 'utf-8');
    }
    const citationDigest = cond.includes('disallowed target')
      ? contentDigestFile(path.join(tmpDir, 'specs/product/uc-demo.md'))
      : digest;
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-C', level: 'integration', outcome: 'passed', citations: [{ id, digest: citationDigest }] }],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
  });

  registry.when('"aisdlc verify testing" evaluates verification evidence', () => {
    try {
      diags = verifyVerificationEvidenceFile(tmpDir);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then(/^blocking diagnostic "([^"]+)" is emitted with exit status "1"$/, ([code]) => {
    assert.ok(diags.some((d) => d.code === code), `Expected ${code}, got: ${JSON.stringify(diags)}`);
  });

  registry.given('a cited "SB-*" or "FR-*" markdown file was edited after the last BDD run', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fr-084-03-stale-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    const specFile = path.join(tmpDir, 'specs/product/fr-s.md');
    fs.writeFileSync(specFile, '---\nid: FR-S\n---\n', 'utf-8');
    const doc = buildVerificationEvidence({
      rootDir: tmpDir,
      results: [{ 'test-id': 'BDD-S', level: 'integration', outcome: 'passed', citations: [{ id: 'FR-S', digest: contentDigestFile(specFile) }] }],
    });
    writeVerificationEvidence(doc, path.join(tmpDir, 'reports/verification-evidence.json'), { rootDir: tmpDir });
    fs.appendFileSync(specFile, '\nEdited\n', 'utf-8');
  });

  registry.when('"aisdlc verify testing" runs without re-executing BDD tests', () => {
    try {
      diags = verifyVerificationEvidenceFile(tmpDir);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('diagnostic "AISDLC006" reports a stale digest and exits with status "1"', () => {
    assert.ok(diags.some((d) => d.code === 'AISDLC006'));
  });
}
