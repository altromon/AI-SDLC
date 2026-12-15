import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import { runVerifyMutation } from '../../packages/cli/src/commands/verify.js';
import {
  cleanupWorkspace,
  createChg086Workspace,
  createPolicyYaml,
  type Chg086FixtureWorkspace,
} from './chg-086-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg086FixtureWorkspace | null = null;
  let missingReportPath = '';
  let gateResult: MutationGateResult | null = null;
  let cliPassed = true;

  registry.given(
    'a CLI invocation of aisdlc verify mutation --report <path> pointing to a nonexistent file or malformed JSON payload',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sb-086-inv-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      missingReportPath = path.join(ws.tmpDir, 'reports/mutation/nonexistent.json');
    }
  );

  registry.when('gate AISDLC007 attempts to load and parse the Stryker mutation report', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      reportPath: missingReportPath,
    });
    cliPassed = runVerifyMutation({
      root: ws.tmpDir,
      policy: ws.policyPath,
      baseline: ws.baselinePath,
      report: missingReportPath,
      silent: true,
    });
  });

  registry.then(
    'gate AISDLC007 transitions directly from REPORT-PENDING to GATE-BLOCKED with a non-zero exit status',
    () => {
      assert.ok(gateResult);
      assert.equal(gateResult.state, 'GATE-BLOCKED');
      assert.equal(gateResult.success, false);
      assert.equal(cliPassed, false);
    }
  );

  registry.then(
    'diagnostic output identifies the missing or invalid report path without crashing with an unhandled exception',
    () => {
      assert.ok(gateResult);
      assert.equal(gateResult.diagnostics.some((d) => d.code === 'AISDLC007' && d.message.length > 0), true);
      if (ws) {
        cleanupWorkspace(ws.tmpDir);
        ws = null;
      }
    }
  );
}
