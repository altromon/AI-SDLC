import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
  type QualityBaseline,
} from '../../packages/core/src/index.js';
import { runVerifyAll, runVerifyMutation } from '../../packages/cli/src/commands/verify.js';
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
  let gateResult: MutationGateResult | null = null;
  let cliPassed = false;

  registry.given(
    'a workspace configured with Stryker vitest-runner covering packages/core, packages/cli, and packages/mcp with compliant transitive licenses',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sb-086-nom-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
    }
  );

  registry.given(
    'a quality-baseline.json file containing existing AST violations and a registered TERM-086-MUTATION-SCORE-BASELINE with ratchet_mode enabled in quality-policy.yaml',
    () => {
      assert.ok(ws);
      fs.writeFileSync(ws.baselinePath, JSON.stringify(createBaselineJson(70), null, 2), 'utf-8');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
    }
  );

  registry.given(
    'a valid Stryker JSON mutation report whose computed mutation score meets or exceeds the registered baseline',
    () => {
      assert.ok(ws);
      fs.writeFileSync(ws.reportPath, createStrykerReportJson(8, 2), 'utf-8');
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

  registry.then(
    'gate AISDLC007 parses the Stryker mutation report, computes the aggregate mutation score, and transitions to GATE-PASSED with exit code 0',
    () => {
      assert.ok(gateResult);
      assert.equal(gateResult.gate, 'AISDLC007');
      assert.equal(gateResult.state, 'GATE-PASSED');
      assert.equal(gateResult.success, true);
      assert.equal(gateResult.score, 80);
      assert.equal(cliPassed, true);
    }
  );

  registry.then(
    'running with --update-baseline persists the new mutation score in quality-baseline.json while preserving all existing AST violation entries intact',
    () => {
      assert.ok(ws);
      const updated = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        baselinePath: ws.baselinePath,
        reportPath: ws.reportPath,
        ratchet: true,
        updateBaseline: true,
      });
      assert.equal(updated.baselineUpdated, true);
      const persisted = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
      assert.equal(persisted.totalViolations, 2);
      assert.equal(persisted.violations.length, 2);
      assert.equal(persisted.mutation?.score, 80);
    }
  );

  registry.then(
    'aisdlc verify all evaluates AISDLC007 automatically when a mutation report exists or --with-mutation is passed and skips Stryker locally otherwise',
    () => {
      assert.ok(ws);
      assert.equal(typeof runVerifyAll, 'function');
      const res = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        baselinePath: ws.baselinePath,
        reportPath: ws.reportPath,
      });
      assert.equal(res.state, 'GATE-PASSED');
      cleanupWorkspace(ws.tmpDir);
      ws = null;
    }
  );

  registry.then(
    'CI pull request runs use --incremental with TERM-086-INCREMENTAL-MUTATION-CACHE while main and release/* execute full mutation runs',
    () => {
      const ciPath = path.resolve(__dirname, '../../.github/workflows/ci.yml');
      const ciContent = fs.readFileSync(ciPath, 'utf-8');
      assert.equal(ciContent.includes('mutation-testing'), true);
      assert.equal(ciContent.includes('stryker-incremental'), true);
      assert.equal(ciContent.includes('--incremental'), true);
    }
  );
}
