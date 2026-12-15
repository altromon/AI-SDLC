import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
  type QualityBaseline,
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
  let pitestResult: MutationGateResult | null = null;
  let initialBaselineRaw = '';

  registry.given('a workspace in which several stacks are auto-detected', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sb-087-override-');
    fs.writeFileSync(path.join(ws.tmpDir, 'pom.xml'), '<project/>', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'go.mod'), 'module example.com/app\n', 'utf-8');
    writeBaseline(ws.baselinePath, {
      engines: {
        gremlins: { score: 90, killed: 9, survived: 1, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
      },
    });
    initialBaselineRaw = fs.readFileSync(ws.baselinePath, 'utf-8');
  });

  registry.given('a valid report for the pitest engine', () => {
    assert.ok(ws);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES.pitest.relPath, ENGINE_FIXTURES.pitest.content);
  });

  registry.when('aisdlc verify mutation --engine pitest is executed', () => {
    assert.ok(ws);
    pitestResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      engine: 'pitest',
    });
  });

  registry.then('only the pitest engine is resolved and evaluated, bypassing stack auto-detection', () => {
    assert.ok(pitestResult);
    assert.equal(pitestResult.success, true);
    assert.equal(pitestResult.engine, 'pitest');
    assert.deepEqual(pitestResult.engines?.map((e) => e.engine), ['pitest']);
  });

  registry.given('engines that were not selected are neither executed nor ratcheted and their baselines remain unchanged', () => {
    assert.ok(ws);
    const current = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
    const before = JSON.parse(initialBaselineRaw) as QualityBaseline;
    assert.deepEqual(current.mutation?.engines?.gremlins, before.mutation?.engines?.gremlins);
  });

  registry.given(
    'an --engine value outside the supported engine ids is rejected with a non-zero exit code listing the supported ids',
    () => {
      assert.ok(ws);
      const invalid = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        engine: 'unknown-engine',
      });
      assert.equal(invalid.success, false);
      assert.equal(invalid.state, 'GATE-BLOCKED');
      assert.match(invalid.diagnostics[0]?.message ?? '', /stryker-js.*stryker-net.*pitest.*mutmut.*cargo-mutants.*gremlins/);
      cleanupChg087Workspace(ws.tmpDir);
      ws = null;
    }
  );
}
