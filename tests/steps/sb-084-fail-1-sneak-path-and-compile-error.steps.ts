import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, checkGherkinInSync, extractGherkinFeatures } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let inSync = true;
  let outOfSyncCount = 0;

  registry.given('a compiled .feature file missing a computed LC-* sneak-path row or manually drifted from its source SB-* artifact', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-084-fail-1-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests/steps'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-drift.md'),
      '---\nid: SB-DRIFT\ntype: structured-behaviour\ntitle: Drift\nwhen: action\nthen:\n  - result\n---\n',
      'utf-8'
    );
    extractGherkinFeatures({ rootDir: tmpDir });
    fs.appendFileSync(path.join(tmpDir, 'tests/features/sb-drift.feature'), '\n    # manual drift\n', 'utf-8');
  });

  registry.when('aisdlc verify gherkin validates synchronization against the SB/LC compiler output', () => {
    try {
      const res = checkGherkinInSync({ rootDir: tmpDir, featuresOnly: true });
      inSync = res.inSync;
      outOfSyncCount = res.outOfSyncFiles.length;
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  registry.then('verification detects the deterministic byte mismatch and exits with status 1', () => {
    assert.equal(inSync, false);
    assert.ok(outOfSyncCount > 0);
  });
}
