import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
  type QualityBaseline,
} from '../../packages/core/src/index.js';
import { emitMutationGateJson, printMutationGateText } from '../../packages/cli/src/commands/verify.js';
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
  let gateResult: MutationGateResult | null = null;

  registry.given('a workspace in which several stacks are auto-detected, for example TypeScript and Python', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sb-087-multi-');
    fs.writeFileSync(path.join(ws.tmpDir, 'package.json'), '{}', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'stryker.config.mjs'), 'export default {};', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'pyproject.toml'), '[project]\nname="app"\n', 'utf-8');
  });

  registry.given(
    'a quality-baseline.json with mutation.engines entries for the detected engines and existing AST violations',
    () => {
      assert.ok(ws);
      writeBaseline(ws.baselinePath, {
        score: 55,
        killed: 11,
        survived: 9,
        timeout: 0,
        noCoverage: 0,
        totalMutants: 20,
        updatedAt: '2026-12-08T00:00:00.000Z',
        engines: {
          'stryker-js': { score: 55, killed: 11, survived: 9, timeout: 0, noCoverage: 0, totalMutants: 20, updatedAt: '2026-12-08T00:00:00.000Z' },
          mutmut: { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
          gremlins: { score: 65, killed: 13, survived: 7, timeout: 0, noCoverage: 0, totalMutants: 20, updatedAt: '2026-12-08T00:00:00.000Z' },
        },
      });
    }
  );

  registry.given(
    'valid reports for every detected engine whose scores meet their own baselines and min_mutation_score',
    () => {
      assert.ok(ws);
      writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES['stryker-js'].relPath, ENGINE_FIXTURES['stryker-js'].content);
      writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES.mutmut.relPath, ENGINE_FIXTURES.mutmut.content);
    }
  );

  registry.when('aisdlc verify mutation --update-baseline is executed without --engine', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
      updateBaseline: true,
    });
  });

  registry.then('every auto-detected engine is evaluated and gate AISDLC007 transitions to GATE-PASSED with exit code 0', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, true);
    assert.equal(gateResult.state, 'GATE-PASSED');
    assert.deepEqual(gateResult.engines?.map((e) => e.engine), ['stryker-js', 'mutmut']);
  });

  registry.given('the output and JSON payload report a separate score, baseline, and verdict per engine', () => {
    assert.ok(gateResult);
    const logs: string[] = [];
    const orig = console.log;
    console.log = (...args: unknown[]) => logs.push(args.map(String).join(' '));
    try {
      emitMutationGateJson(gateResult);
      printMutationGateText(gateResult);
    } finally {
      console.log = orig;
    }
    const json = JSON.parse(logs[0]);
    assert.equal(json.engines.length, 2);
    assert.ok(logs.slice(1).join('\n').includes('stryker-js'));
    assert.ok(logs.slice(1).join('\n').includes('mutmut'));
  });

  registry.given(
    /^quality-baseline\.json stores each evaluated engine under mutation\.engines\.([^"]+) while AST violations and baselines of non-evaluated engines remain unchanged$/,
    () => {
      assert.ok(ws);
      const persisted = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
      assert.equal(persisted.totalViolations, 2);
      assert.equal(persisted.violations.length, 2);
      assert.equal(persisted.mutation?.engines?.['stryker-js']?.score, 60);
      assert.equal(persisted.mutation?.engines?.mutmut?.score, 80);
      assert.equal(persisted.mutation?.engines?.gremlins?.score, 65);
      cleanupChg087Workspace(ws.tmpDir);
      ws = null;
    }
  );
}
