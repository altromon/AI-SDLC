import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import { runVerifyMutation } from '../../packages/cli/src/commands/verify.js';
import {
  cleanupWorkspace,
  createBaselineJson,
  createChg086Workspace,
  createPolicyYaml,
  createStrykerReportJson,
  type Chg086FixtureWorkspace,
} from './chg-086-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg086FixtureWorkspace | null = null;
  let initialBaselineRaw = '';
  let gateResult: MutationGateResult | null = null;
  let cliPassed = true;

  registry.given(
    'a quality-baseline.json file with a registered TERM-086-MUTATION-SCORE-BASELINE and ratchet_mode enabled in quality-policy.yaml',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sb-086-reg-');
      initialBaselineRaw = JSON.stringify(createBaselineJson(80), null, 2);
      fs.writeFileSync(ws.baselinePath, initialBaselineRaw, 'utf-8');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
    }
  );

  registry.given(
    'a valid Stryker JSON mutation report whose computed mutation score is lower than the registered baseline score',
    () => {
      assert.ok(ws);
      fs.writeFileSync(ws.reportPath, createStrykerReportJson(6, 4), 'utf-8');
    }
  );

  registry.when('aisdlc verify mutation or aisdlc verify all evaluates gate AISDLC007', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      reportPath: ws.reportPath,
      ratchet: true,
    });
    cliPassed = runVerifyMutation({
      root: ws.tmpDir,
      policy: ws.policyPath,
      baseline: ws.baselinePath,
      report: ws.reportPath,
      ratchet: true,
      silent: true,
    });
  });

  registry.then('gate AISDLC007 transitions to GATE-BLOCKED and exits with a non-zero status code', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
    assert.equal(gateResult.success, false);
    assert.equal(cliPassed, false);
  });

  registry.then(
    'diagnostic output reports the current mutation score, the registered baseline score, and the negative regression delta',
    () => {
      assert.ok(gateResult);
      const diag = gateResult.diagnostics.find((d) => d.code === 'AISDLC007');
      assert.ok(diag);
      assert.equal(diag.currentScore, 60);
      assert.equal(diag.baselineScore, 80);
      assert.ok((diag.delta ?? 0) < 0);
    }
  );

  registry.then('quality-baseline.json remains unchanged without lowering the registered floor', () => {
    assert.ok(ws);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupWorkspace(ws.tmpDir);
    ws = null;
  });
}
