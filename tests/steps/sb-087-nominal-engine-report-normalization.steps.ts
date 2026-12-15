import assert from 'node:assert/strict';
import {
  BddStepRegistry,
  MUTATION_ENGINE_IDS,
  normalizeMutationReport,
  verifyMutationGate,
  type MutationEngineId,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import { runVerifyMutation } from '../../packages/cli/src/commands/verify.js';
import {
  cleanupChg087Workspace,
  createChg087Workspace,
  ENGINE_FIXTURES,
  writeFixtureReport,
  type Chg087Workspace,
} from './chg-087-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg087Workspace | null = null;
  const results = new Map<MutationEngineId, { gate: MutationGateResult; cliPassed: boolean }>();

  registry.given(
    'a realistic native report fixture for each engine stryker-js, stryker-net, pitest, mutmut, cargo-mutants, and gremlins with known killed, survived, timeout, no coverage, compile error, and ignored mutant counts',
    () => {
      cleanupChg087Workspace(ws?.tmpDir);
      ws = createChg087Workspace('sb-087-norm-');
      results.clear();
      for (const id of MUTATION_ENGINE_IDS) {
        const spec = ENGINE_FIXTURES[id];
        writeFixtureReport(ws.tmpDir, spec.relPath, spec.content);
      }
    }
  );

  registry.given('no mutation tool installed on the host', () => {
    assert.ok(ws);
  });

  registry.when(
    /^aisdlc verify mutation --engine ([^"]+) --report ([^"]+) evaluates gate AISDLC007 for each engine$/,
    () => {
      assert.ok(ws);
      for (const id of MUTATION_ENGINE_IDS) {
        const spec = ENGINE_FIXTURES[id];
        const gate = verifyMutationGate({
          rootDir: ws.tmpDir,
          policyPath: ws.policyPath,
          engine: id,
          reportPath: spec.relPath,
          run: false,
        });
        const cliPassed = runVerifyMutation({
          root: ws.tmpDir,
          policy: ws.policyPath,
          engine: id,
          report: spec.relPath,
          run: false,
          silent: true,
        });
        results.set(id, { gate, cliPassed });
      }
    }
  );

  registry.then(
    'each fixture normalizes into a mutation report summary whose counts and score equal the expected values for that engine',
    () => {
      for (const id of MUTATION_ENGINE_IDS) {
        const expected = ENGINE_FIXTURES[id].expected;
        const entry = results.get(id);
        assert.ok(entry, `Missing result for ${id}`);
        assert.equal(entry.gate.success, true);
        assert.equal(entry.cliPassed, true);
        assert.equal(entry.gate.killed, expected.killed);
        assert.equal(entry.gate.survived, expected.survived);
        assert.equal(entry.gate.timeout, expected.timeout);
        assert.equal(entry.gate.noCoverage, expected.noCoverage);
        assert.equal(entry.gate.compileError, expected.compileError);
        assert.equal(entry.gate.ignored, expected.ignored);
        assert.equal(entry.gate.totalMutants, expected.totalMutants);
        assert.ok(Math.abs(entry.gate.score - expected.score) < 1e-6);
      }
    }
  );

  registry.given('normalizing the same fixture twice yields byte-identical summaries', () => {
    for (const id of MUTATION_ENGINE_IDS) {
      const first = normalizeMutationReport(id, ENGINE_FIXTURES[id].content);
      const second = normalizeMutationReport(id, ENGINE_FIXTURES[id].content);
      assert.equal(JSON.stringify(first), JSON.stringify(second));
    }
  });

  registry.given('the gate output identifies the evaluated engine id alongside its summary', () => {
    for (const id of MUTATION_ENGINE_IDS) {
      const entry = results.get(id);
      assert.ok(entry);
      assert.equal(entry.gate.engine, id);
      assert.equal(entry.gate.engines?.[0]?.engine, id);
    }
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });
}
