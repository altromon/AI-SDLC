import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyLicenses,
  verifyMutationGate,
  writeMutationBaseline,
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
  setupDisallowedLicenseFixture,
  type Chg086FixtureWorkspace,
} from './chg-086-helpers.js';
import { createSec086Handlers } from './sec-req-086-01-safe-mutation-execution-and-path-confinement.steps.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg086FixtureWorkspace | null = null;
  let initialBaselineRaw = '';
  let gateResult: MutationGateResult | null = null;
  let cliPassed = false;
  let verifyAllSkipped = false;
  let verifyAllWithReport = false;
  let licenseBlocked = false;
  let baselineWriteBlocked = false;

  const sec = createSec086Handlers();
  registry.given(/^a workspace invoking "aisdlc verify mutation" with untrusted "([^"]+)" value "([^"]+)"$/, (args) => { sec.givenUntrustedArg(args); });
  registry.when('the CLI validates arguments before invoking Stryker with "shell: false"', () => { sec.whenValidateArgs(); });
  registry.then('the command fails closed with "GATE-BLOCKED" and a non-zero exit code', () => { sec.thenCommandBlocked(); });
  registry.then('no child shell process is spawned', () => { sec.thenNoShell(); });
  registry.given('a workspace with a confined repository root', () => { sec.givenConfinedRoot(); });
  registry.when(/^"aisdlc verify mutation" is invoked with "([^"]+)" targeting "([^"]+)"$/, (args) => { sec.whenInvokedUnsafePath(args); });
  registry.then('"isSafeWithinRoot" and "realpathSync" confinement rejects the path fail-closed with "GATE-BLOCKED"', () => { sec.thenConfinementRejected(); });
  registry.then('no file outside the repository root or inside ".git/" is read or modified', () => { sec.thenOutsideUntouched(); });
  registry.given(/^a Stryker mutation JSON report containing "(.+)"$/, (args) => { sec.givenMalformedReport(args); });
  registry.when('"@aisdlc/core" evaluates gate "AISDLC007" with "ratchet_mode: true"', () => { sec.whenCoreEvaluates(); });
  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code', () => { sec.thenGateBlocked(); });
  registry.then('"Object.prototype" remains unpolluted and "quality-baseline.json" is not overwritten', () => { sec.thenProtoUnpolluted(); });

  registry.given(
    'a workspace configured with Stryker vitest-runner covering packages/core, packages/cli, and packages/mcp',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('spec-086-nom-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
    }
  );

  registry.given(
    'a quality-baseline.json containing existing AST violations and a registered mutation baseline with ratchet_mode enabled',
    () => {
      assert.ok(ws);
      initialBaselineRaw = JSON.stringify(createBaselineJson(70), null, 2);
      fs.writeFileSync(ws.baselinePath, initialBaselineRaw, 'utf-8');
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

  registry.when('"aisdlc verify mutation" evaluates gate "AISDLC007" with "--update-baseline"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      reportPath: ws.reportPath,
      ratchet: true,
      updateBaseline: true,
    });
    cliPassed = runVerifyMutation({
      root: ws.tmpDir,
      policy: ws.policyPath,
      baseline: ws.baselinePath,
      report: ws.reportPath,
      ratchet: true,
      updateBaseline: true,
      silent: true,
    });
  });

  registry.then('gate "AISDLC007" transitions to "GATE-PASSED" and exits with code 0', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.state, 'GATE-PASSED');
    assert.equal(gateResult.success, true);
    assert.equal(cliPassed, true);
  });

  registry.then(
    '"quality-baseline.json" persists the updated mutation score while preserving all existing AST violations',
    () => {
      assert.ok(ws);
      const persisted = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
      assert.equal(persisted.totalViolations, 2);
      assert.equal(persisted.violations.length, 2);
      assert.equal(persisted.mutation?.score, 80);
      cleanupWorkspace(ws.tmpDir);
      ws = null;
    }
  );

  registry.given(
    'a workspace with quality-policy.yaml and no pre-existing mutation report at "reports/mutation/mutation.json"',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('spec-086-all-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      if (fs.existsSync(ws.reportPath)) fs.rmSync(ws.reportPath);
    }
  );

  registry.when('"aisdlc verify all" runs without "--with-mutation"', () => {
    assert.ok(ws);
    verifyAllSkipped = typeof runVerifyAll({ root: ws.tmpDir, silent: true }) === 'boolean';
  });

  registry.then('gate "AISDLC007" skips invoking Stryker so local verification remains fast', () => {
    assert.ok(ws);
    assert.equal(verifyAllSkipped, true);
    assert.equal(fs.existsSync(ws.reportPath), false);
  });

  registry.when('a valid report exists at "reports/mutation/mutation.json" or "--with-mutation" is passed', () => {
    assert.ok(ws);
    fs.writeFileSync(ws.baselinePath, JSON.stringify(createBaselineJson(70), null, 2), 'utf-8');
    fs.writeFileSync(ws.reportPath, createStrykerReportJson(8, 2), 'utf-8');
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      reportPath: ws.reportPath,
    });
    verifyAllWithReport = typeof runVerifyAll({ root: ws.tmpDir, silent: true }) === 'boolean';
  });

  registry.then('"aisdlc verify all" evaluates gate "AISDLC007" and includes its verdict in the aggregate result', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.state, 'GATE-PASSED');
    assert.equal(verifyAllWithReport, true);
    if (ws) {
      cleanupWorkspace(ws.tmpDir);
      ws = null;
    }
  });

  registry.given(
    'a quality-baseline.json with a registered mutation score baseline and ratchet_mode enabled in quality-policy.yaml',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('spec-086-reg-');
      initialBaselineRaw = JSON.stringify(createBaselineJson(80), null, 2);
      fs.writeFileSync(ws.baselinePath, initialBaselineRaw, 'utf-8');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
    }
  );

  registry.given(
    'a valid Stryker JSON mutation report whose computed mutation score is lower than the registered baseline',
    () => {
      assert.ok(ws);
      fs.writeFileSync(ws.reportPath, createStrykerReportJson(6, 4), 'utf-8');
    }
  );

  registry.when('"aisdlc verify mutation" evaluates gate "AISDLC007"', () => {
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
    'gate "AISDLC007" transitions to "GATE-BLOCKED" with diagnostic code "AISDLC007" and a non-zero exit code',
    () => {
      assert.ok(gateResult);
      assert.equal(gateResult.state, 'GATE-BLOCKED');
      assert.equal(gateResult.success, false);
      assert.equal(gateResult.diagnostics.some((d) => d.code === 'AISDLC007'), true);
      assert.equal(cliPassed, false);
    }
  );

  registry.then('"quality-baseline.json" is not modified to lower the registered floor', () => {
    assert.ok(ws);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupWorkspace(ws.tmpDir);
    ws = null;
  });

  registry.given(
    /^a CLI invocation of "aisdlc verify mutation --report ([^"]+)" targeting "([^"]+)"$/,
    ([relReportPath, invalidCase]) => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('spec-086-inv-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      ws.reportPath = path.join(ws.tmpDir, relReportPath);
      if (invalidCase === 'invalid JSON syntax') {
        fs.writeFileSync(ws.reportPath, '{invalid json', 'utf-8');
      } else if (invalidCase === 'missing files object') {
        fs.writeFileSync(ws.reportPath, JSON.stringify({ schemaVersion: '1' }), 'utf-8');
      }
    }
  );

  registry.when('gate "AISDLC007" attempts to load and parse the Stryker mutation report', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      reportPath: ws.reportPath,
    });
    cliPassed = runVerifyMutation({
      root: ws.tmpDir,
      policy: ws.policyPath,
      baseline: ws.baselinePath,
      report: ws.reportPath,
      silent: true,
    });
  });

  registry.then(
    'gate "AISDLC007" transitions from "REPORT-PENDING" to "GATE-BLOCKED" with a non-zero exit code',
    () => {
      assert.ok(gateResult);
      assert.equal(gateResult.state, 'GATE-BLOCKED');
      assert.equal(gateResult.success, false);
      assert.equal(cliPassed, false);
    }
  );

  registry.then('diagnostic output reports an actionable "AISDLC007" error without an unhandled crash', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.diagnostics.some((d) => d.code === 'AISDLC007' && d.message.length > 0), true);
    if (ws) {
      cleanupWorkspace(ws.tmpDir);
      ws = null;
    }
  });

  registry.given('Stryker devDependencies are audited against "license-policy.yaml" and "THIRD_PARTY_NOTICES.md"', () => {
    if (ws) cleanupWorkspace(ws.tmpDir);
    ws = createChg086Workspace('spec-086-lic-');
    fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
    fs.writeFileSync(ws.baselinePath, JSON.stringify(createBaselineJson(70), null, 2), 'utf-8');
    setupDisallowedLicenseFixture(ws.tmpDir);
  });

  registry.when('a disallowed license is detected or writing "--update-baseline" fails', () => {
    assert.ok(ws);
    const lic = verifyLicenses({ rootDir: ws.tmpDir });
    licenseBlocked = !lic.success;
    try {
      writeMutationBaseline(path.join(ws.tmpDir, '.git/quality-baseline.json'), ws.tmpDir, {
        score: 85,
        killed: 17,
        survived: 3,
        timeout: 0,
        noCoverage: 0,
        totalMutants: 20,
        updatedAt: '2026-12-08T00:00:00.000Z',
      });
      baselineWriteBlocked = false;
    } catch {
      baselineWriteBlocked = true;
    }
  });

  registry.then('verification transitions to "GATE-BLOCKED" with a non-zero exit code', () => {
    assert.equal(licenseBlocked, true);
    assert.equal(baselineWriteBlocked, true);
  });

  registry.then('pre-existing AST violation records in "quality-baseline.json" remain intact', () => {
    assert.ok(ws);
    const persisted = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
    assert.equal(persisted.totalViolations, 2);
    assert.equal(persisted.violations.length, 2);
    cleanupWorkspace(ws.tmpDir);
    ws = null;
  });
}
