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
  let initialBaselineRaw = '';
  let gateResult: MutationGateResult | null = null;

  registry.given('a multi-stack workspace with per-engine baselines and ratchet enforcement enabled', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sb-087-fail1-');
    fs.writeFileSync(path.join(ws.tmpDir, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'go.mod'), 'module example.com/app\n', 'utf-8');
    writeBaseline(ws.baselinePath, {
      engines: {
        'cargo-mutants': { score: 90, killed: 9, survived: 1, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
        gremlins: { score: 40, killed: 4, survived: 6, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
      },
    });
    initialBaselineRaw = fs.readFileSync(ws.baselinePath, 'utf-8');
  });

  registry.given(
    'valid reports in which one engine scores below its own baseline or below min_mutation_score while the other engines score above theirs',
    () => {
      assert.ok(ws);
      // cargo-mutants scores 75% (< 90% baseline), gremlins scores 50% (>= 40% & >= 50% min)
      writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES['cargo-mutants'].relPath, ENGINE_FIXTURES['cargo-mutants'].content);
      writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES.gremlins.relPath, ENGINE_FIXTURES.gremlins.content);
    }
  );

  registry.when('aisdlc verify mutation evaluates gate AISDLC007 for all detected engines', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
      updateBaseline: true,
    });
  });

  registry.then('gate AISDLC007 transitions to GATE-BLOCKED with a non-zero exit code', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('the diagnostic names the regressing engine with its current score, threshold, and delta', () => {
    assert.ok(gateResult);
    const diag = gateResult.diagnostics.find((d) => d.engine === 'cargo-mutants');
    assert.ok(diag);
    assert.equal(diag.currentScore, 75);
    assert.equal(diag.baselineScore, 90);
    assert.ok(typeof diag.delta === 'number' && diag.delta < 0);
  });

  registry.given('higher scores of the other engines do not compensate for the regressing engine', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
  });

  registry.given('no baseline is updated even when --update-baseline is requested', () => {
    assert.ok(ws);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });
}
