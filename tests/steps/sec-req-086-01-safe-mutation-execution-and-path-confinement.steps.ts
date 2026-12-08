import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  parseStrykerMutationReport,
  runStrykerMutation,
  verifyMutationGate,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import {
  cleanupWorkspace,
  createBaselineJson,
  createChg086Workspace,
  createPolicyYaml,
  type Chg086FixtureWorkspace,
} from './chg-086-helpers.js';

export function createSec086Handlers() {
  let ws: Chg086FixtureWorkspace | null = null;
  let untrustedFlag = '';
  let untrustedPayload = '';
  let malformedPayload = '';
  let initialBaselineRaw = '';
  let gateResult: MutationGateResult | null = null;
  let runOk = true;
  let outsidePath = '';
  let outsideContentBefore = '';

  return {
    givenUntrustedArg: ([flag, payload]: string[]) => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sec-086-arg-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      untrustedFlag = flag;
      untrustedPayload = payload;
    },
    whenValidateArgs: () => {
      assert.ok(ws);
      const opts =
        untrustedFlag === '--mutate'
          ? { rootDir: ws.tmpDir, mutate: untrustedPayload, run: true }
          : { rootDir: ws.tmpDir, configPath: untrustedPayload, run: true };
      const runRes = runStrykerMutation(opts);
      runOk = runRes.ok;
      gateResult = verifyMutationGate({
        ...opts,
        policyPath: ws.policyPath,
        baselinePath: ws.baselinePath,
      });
    },
    thenCommandBlocked: () => {
      assert.ok(gateResult);
      assert.equal(runOk, false);
      assert.equal(gateResult.state, 'GATE-BLOCKED');
      assert.equal(gateResult.success, false);
    },
    thenNoShell: () => {
      assert.equal(runOk, false);
      if (ws) {
        cleanupWorkspace(ws.tmpDir);
        ws = null;
      }
    },
    givenConfinedRoot: () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sec-086-path-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      outsidePath = path.join(os.tmpdir(), `outside-086-${Date.now()}.json`);
      outsideContentBefore = '{"sentinel":"do-not-touch"}';
      fs.writeFileSync(outsidePath, outsideContentBefore, 'utf-8');
      try {
        fs.symlinkSync(outsidePath, path.join(ws.tmpDir, 'reports/symlink-outside.json'));
      } catch {
        // Symlink creation may require elevation on Windows; missing symlink still fails closed.
      }
    },
    whenInvokedUnsafePath: ([flag, unsafePath]: string[]) => {
      assert.ok(ws);
      const opts =
        flag === '--report'
          ? { rootDir: ws.tmpDir, policyPath: ws.policyPath, reportPath: unsafePath }
          : {
              rootDir: ws.tmpDir,
              policyPath: ws.policyPath,
              baselinePath: unsafePath,
              reportPath: ws.reportPath,
              updateBaseline: true,
            };
      gateResult = verifyMutationGate(opts);
    },
    thenConfinementRejected: () => {
      assert.ok(gateResult);
      assert.equal(gateResult.state, 'GATE-BLOCKED');
      assert.equal(gateResult.success, false);
    },
    thenOutsideUntouched: () => {
      assert.equal(fs.readFileSync(outsidePath, 'utf-8'), outsideContentBefore);
      if (fs.existsSync(outsidePath)) fs.rmSync(outsidePath, { force: true });
      if (ws) {
        cleanupWorkspace(ws.tmpDir);
        ws = null;
      }
    },
    givenMalformedReport: ([payload]: string[]) => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sec-086-json-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      initialBaselineRaw = JSON.stringify(createBaselineJson(70), null, 2);
      fs.writeFileSync(ws.baselinePath, initialBaselineRaw, 'utf-8');
      malformedPayload = payload;
      const body = payload.startsWith('{')
        ? payload
        : JSON.stringify({ files: { 'packages/core/src/a.ts': { mutants: [] } }, mutationScore: 'NaN' });
      fs.writeFileSync(ws.reportPath, body, 'utf-8');
    },
    whenCoreEvaluates: () => {
      assert.ok(ws);
      if (malformedPayload.includes('__proto__')) {
        assert.throws(() => parseStrykerMutationReport(malformedPayload));
      }
      gateResult = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        baselinePath: ws.baselinePath,
        reportPath: ws.reportPath,
        ratchet: true,
        updateBaseline: true,
      });
    },
    thenGateBlocked: () => {
      assert.ok(gateResult);
      assert.equal(gateResult.state, 'GATE-BLOCKED');
      assert.equal(gateResult.success, false);
    },
    thenProtoUnpolluted: () => {
      assert.ok(ws);
      assert.equal(({} as Record<string, unknown>).polluted, undefined);
      assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
      cleanupWorkspace(ws.tmpDir);
      ws = null;
    },
  };
}

export function registerSteps(registry: BddStepRegistry): void {
  const h = createSec086Handlers();
  registry.given(/^a workspace invoking "aisdlc verify mutation" with untrusted "([^"]+)" value "([^"]+)"$/, (args) => { h.givenUntrustedArg(args); });
  registry.when('the CLI validates arguments before invoking Stryker with "shell: false"', () => { h.whenValidateArgs(); });
  registry.then('the command fails closed with "GATE-BLOCKED" and a non-zero exit code', () => { h.thenCommandBlocked(); });
  registry.then('no child shell process is spawned', () => { h.thenNoShell(); });
  registry.given('a workspace with a confined repository root', () => { h.givenConfinedRoot(); });
  registry.when(/^"aisdlc verify mutation" is invoked with "([^"]+)" targeting "([^"]+)"$/, (args) => { h.whenInvokedUnsafePath(args); });
  registry.then('"isSafeWithinRoot" and "realpathSync" confinement rejects the path fail-closed with "GATE-BLOCKED"', () => { h.thenConfinementRejected(); });
  registry.then('no file outside the repository root or inside ".git/" is read or modified', () => { h.thenOutsideUntouched(); });
  registry.given(/^a Stryker mutation JSON report containing "(.+)"$/, (args) => { h.givenMalformedReport(args); });
  registry.when('"@aisdlc/core" evaluates gate "AISDLC007" with "ratchet_mode: true"', () => { h.whenCoreEvaluates(); });
  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code', () => { h.thenGateBlocked(); });
  registry.then('"Object.prototype" remains unpolluted and "quality-baseline.json" is not overwritten', () => { h.thenProtoUnpolluted(); });
}
