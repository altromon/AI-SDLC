import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import {
  cleanupChg087Workspace,
  createChg087Workspace,
  ENGINE_FIXTURES,
  writeBaseline,
  writeFixtureReport,
  type Chg087Workspace,
} from './chg-087-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg087Workspace | null = null;
  let passResult: MutationGateResult | null = null;

  registry.given(
    'a Stryker-only workspace whose quality-baseline.json holds only the CHG-086 top-level mutation block without mutation.engines entries',
    () => {
      cleanupChg087Workspace(ws?.tmpDir);
      ws = createChg087Workspace('sb-087-legacy-');
      fs.writeFileSync(path.join(ws.tmpDir, 'package.json'), '{}', 'utf-8');
      fs.writeFileSync(path.join(ws.tmpDir, 'stryker.config.mjs'), 'export default {};', 'utf-8');
      writeBaseline(ws.baselinePath, {
        score: 60,
        killed: 6,
        survived: 4,
        timeout: 0,
        noCoverage: 0,
        totalMutants: 10,
        updatedAt: '2026-12-08T00:00:00.000Z',
      });
    }
  );

  registry.given('a valid Stryker mutation report whose score meets the legacy baseline', () => {
    assert.ok(ws);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES['stryker-js'].relPath, ENGINE_FIXTURES['stryker-js'].content);
  });

  registry.when('aisdlc verify mutation evaluates gate AISDLC007 without --engine', () => {
    assert.ok(ws);
    passResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
    });
  });

  registry.then('the stryker-js engine is ratcheted against the legacy top-level mutation baseline', () => {
    assert.ok(passResult);
    assert.equal(passResult.success, true);
    assert.equal(passResult.baselineScore, 60);
    assert.equal(passResult.engine, 'stryker-js');
  });

  registry.given('the verdict, exit code, and existing CHG-086 output fields are identical to CHG-086 behaviour', () => {
    assert.ok(passResult);
    assert.equal(passResult.gate, 'AISDLC007');
    assert.equal(passResult.state, 'GATE-PASSED');
    assert.equal(passResult.score, 60);
  });

  registry.given('a score below the legacy baseline still blocks gate AISDLC007', () => {
    assert.ok(ws);
    writeFixtureReport(
      ws.tmpDir,
      ENGINE_FIXTURES['stryker-js'].relPath,
      JSON.stringify({
        schemaVersion: '1',
        files: { 'src/a.ts': { mutants: [{ status: 'Killed' }, { status: 'Survived' }, { status: 'Survived' }] } },
      })
    );
    const failResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
    });
    assert.equal(failResult.success, false);
    assert.equal(failResult.state, 'GATE-BLOCKED');
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });
}
