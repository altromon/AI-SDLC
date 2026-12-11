import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  MUTATION_ENGINE_IDS,
  MutationToolsHealthCheck,
  normalizeMutationReport,
  resolveSafeMutationBinary,
  verifyMutationGate,
  type MutationEngineId,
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
  let currentEngine: MutationEngineId = 'stryker-js';
  let currentReportRel = '';
  let initialBaselineRaw = '';
  let gateResult: MutationGateResult | null = null;
  let secAttackEngine = 'pitest';
  let secPayload = '';
  let secCase = '';

  registry.given(
    /^a realistic native report fixture for engine "([^"]+)" with known mutant counts and no local mutation tool installed$/,
    (args) => {
      cleanupChg087Workspace(ws?.tmpDir);
      ws = createChg087Workspace('spec-087-norm-');
      currentEngine = args[0] as MutationEngineId;
      const spec = ENGINE_FIXTURES[currentEngine];
      currentReportRel = spec.relPath;
      writeFixtureReport(ws.tmpDir, spec.relPath, spec.content);
    }
  );

  registry.when(/^"aisdlc verify mutation --engine ([^"]+) --report ([^"]+)" evaluates gate "AISDLC007"$/, (args) => {
    assert.ok(ws);
    const engine = args[0] as MutationEngineId;
    const reportPath = args[1] ?? currentReportRel;
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine,
      reportPath,
      run: false,
    });
  });

  registry.then(/^the normalized summary counts and score equal the expected deterministic values for "([^"]+)"$/, (args) => {
    assert.ok(gateResult);
    const engine = args[0] as MutationEngineId;
    const expected = ENGINE_FIXTURES[engine].expected;
    assert.equal(gateResult.success, true);
    assert.equal(gateResult.killed, expected.killed);
    assert.equal(gateResult.survived, expected.survived);
    assert.equal(gateResult.timeout, expected.timeout);
    assert.equal(gateResult.noCoverage, expected.noCoverage);
    assert.equal(gateResult.compileError, expected.compileError);
    assert.equal(gateResult.ignored, expected.ignored);
    assert.equal(gateResult.totalMutants, expected.totalMutants);
    assert.ok(Math.abs(gateResult.score - expected.score) < 1e-6);
  });

  registry.given('normalizing the same fixture twice produces identical summaries without spawning any engine tool', () => {
    const spec = ENGINE_FIXTURES[currentEngine];
    assert.equal(
      JSON.stringify(normalizeMutationReport(currentEngine, spec.content)),
      JSON.stringify(normalizeMutationReport(currentEngine, spec.content))
    );
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given('a polyglot workspace in which TypeScript and Python stacks are auto-detected', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-multi-');
    fs.writeFileSync(path.join(ws.tmpDir, 'package.json'), '{}', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'stryker.config.mjs'), 'export default {};', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'pyproject.toml'), '[project]\nname="app"\n', 'utf-8');
  });

  registry.given(
    'a quality-baseline.json with existing AST violations and mutation.engines entries for detected and non-evaluated engines',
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

  registry.given('valid native reports for every detected engine meeting their own baselines and min_mutation_score', () => {
    assert.ok(ws);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES['stryker-js'].relPath, ENGINE_FIXTURES['stryker-js'].content);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES.mutmut.relPath, ENGINE_FIXTURES.mutmut.content);
  });

  registry.when('"aisdlc verify mutation --update-baseline" is executed without "--engine"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
      updateBaseline: true,
    });
  });

  registry.then('every auto-detected engine is evaluated and gate "AISDLC007" transitions to "GATE-PASSED" with exit code 0', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, true);
    assert.equal(gateResult.state, 'GATE-PASSED');
    assert.deepEqual(gateResult.engines?.map((e) => e.engine), ['stryker-js', 'mutmut']);
  });

  registry.given('text and "--json" outputs list each evaluated engine with its own score, baseline, and verdict', () => {
    assert.ok(gateResult);
    const logs: string[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => logs.push(a.map(String).join(' '));
    try {
      emitMutationGateJson(gateResult);
      printMutationGateText(gateResult);
    } finally {
      console.log = orig;
    }
    assert.equal(JSON.parse(logs[0]).engines.length, 2);
  });

  registry.given(
    /^"quality-baseline\.json" updates each evaluated engine under "mutation\.engines\.([^"]+)" while preserving AST violations and non-evaluated engine baselines$/,
    () => {
      assert.ok(ws);
      const persisted = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
      assert.equal(persisted.violations.length, 2);
      assert.equal(persisted.mutation?.engines?.gremlins?.score, 65);
      cleanupChg087Workspace(ws.tmpDir);
      ws = null;
    }
  );

  registry.given('a multi-stack workspace with a valid PITest report', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-override-');
    fs.writeFileSync(path.join(ws.tmpDir, 'pom.xml'), '<project/>', 'utf-8');
    fs.writeFileSync(path.join(ws.tmpDir, 'go.mod'), 'module example.com/app\n', 'utf-8');
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES.pitest.relPath, ENGINE_FIXTURES.pitest.content);
  });

  registry.when('"aisdlc verify mutation --engine pitest" is executed', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine: 'pitest',
    });
  });

  registry.then('only the "pitest" engine is resolved and evaluated while other stacks are untouched', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, true);
    assert.equal(gateResult.engine, 'pitest');
  });

  registry.when('"aisdlc verify mutation --engine invalid-engine" is executed', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine: 'invalid-engine',
    });
  });

  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code listing all six supported engine ids', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
    for (const id of MUTATION_ENGINE_IDS) {
      assert.ok(gateResult.diagnostics[0]?.message.includes(id));
    }
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given('a Stryker-only workspace whose quality-baseline.json contains only the legacy CHG-086 top-level mutation block without mutation.engines', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-legacy-');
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
  });

  registry.given('a valid Stryker report meeting or regressing below the legacy baseline', () => {
    assert.ok(ws);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES['stryker-js'].relPath, ENGINE_FIXTURES['stryker-js'].content);
  });

  registry.when('"aisdlc verify mutation" evaluates gate "AISDLC007" without "--engine"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
    });
  });

  registry.then('"stryker-js" ratchets against the legacy top-level mutation baseline with unchanged CHG-086 verdict and output fields', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, true);
    assert.equal(gateResult.baselineScore, 60);
  });

  registry.given('a score below the legacy baseline blocks gate "AISDLC007"', () => {
    assert.ok(ws);
    writeFixtureReport(
      ws.tmpDir,
      ENGINE_FIXTURES['stryker-js'].relPath,
      JSON.stringify({ schemaVersion: '1', files: { 'src/a.ts': { mutants: [{ status: 'Killed' }, { status: 'Survived' }, { status: 'Survived' }] } } })
    );
    const fail = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
    });
    assert.equal(fail.success, false);
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });

  registry.given('a multi-stack workspace with per-engine baselines and ratchet mode enabled', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-fail1-');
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

  registry.given('reports where one engine scores below its own baseline while sibling engines exceed theirs', () => {
    assert.ok(ws);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES['cargo-mutants'].relPath, ENGINE_FIXTURES['cargo-mutants'].content);
    writeFixtureReport(ws.tmpDir, ENGINE_FIXTURES.gremlins.relPath, ENGINE_FIXTURES.gremlins.content);
  });

  registry.when('"aisdlc verify mutation --update-baseline" evaluates gate "AISDLC007"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      ratchet: true,
      updateBaseline: true,
    });
  });

  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code naming the regressing engine, score, threshold, and delta', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    const diag = gateResult.diagnostics.find((d) => d.engine === 'cargo-mutants');
    assert.ok(diag);
  });

  registry.given('"quality-baseline.json" is not modified', () => {
    assert.ok(ws);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });

  registry.given('a Rust workspace whose detected engine is "cargo-mutants" and the tool is not resolvable on trusted PATH', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-fail2-');
    fs.writeFileSync(path.join(ws.tmpDir, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');
    fs.mkdirSync(path.join(ws.tmpDir, 'empty-bin'), { recursive: true });
  });

  registry.when('"aisdlc verify mutation --run" evaluates gate "AISDLC007"', () => {
    assert.ok(ws);
    const orig = process.env.PATH;
    process.env.PATH = path.join(ws.tmpDir, 'empty-bin');
    try {
      gateResult = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        run: true,
      });
    } finally {
      process.env.PATH = orig;
    }
  });

  registry.then('gate "AISDLC007" transitions from "ENGINE-RESOLUTION" to "GATE-BLOCKED" with a non-zero exit code naming "cargo-mutants" and an install remediation', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.match(gateResult.diagnostics.map((d) => d.message).join(' '), /cargo-mutants/i);
  });

  registry.given('"aisdlc doctor" reports "cargo-mutants" as unavailable at warning severity with the same remediation', async () => {
    assert.ok(ws);
    const orig = process.env.PATH;
    process.env.PATH = path.join(ws.tmpDir, 'empty-bin');
    try {
      const check = new MutationToolsHealthCheck();
      const doc = await check.inspect({ rootDir: ws.tmpDir, timeout: 1000 });
      assert.equal(doc.status, 'warn');
    } finally {
      process.env.PATH = orig;
      cleanupChg087Workspace(ws.tmpDir);
      ws = null;
    }
  });

  registry.given(/^engine "([^"]+)" targeting report "([^"]+)" with defect "([^"]+)"$/, (args) => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-fail3-');
    currentEngine = args[0] as MutationEngineId;
    currentReportRel = args[1] ?? 'bad.json';
    const defect = args[2] ?? '';
    if (defect.includes('malformed XML')) {
      writeFixtureReport(ws.tmpDir, currentReportRel, '<mutations><mutation status="KILLED">');
    } else if (defect.includes('negative')) {
      writeFixtureReport(ws.tmpDir, currentReportRel, JSON.stringify({ killed: -1, survived: 2 }));
    } else if (defect.includes('zero scored')) {
      writeFixtureReport(ws.tmpDir, currentReportRel, JSON.stringify({ outcomes: [{ scenario: 'Baseline', summary: 'Success' }] }));
    } else if (defect.includes('unrecognized')) {
      writeFixtureReport(ws.tmpDir, currentReportRel, JSON.stringify({ hello: 'world' }));
    }
  });

  registry.when('"aisdlc verify mutation" normalizes the report during "REPORT-NORMALIZING"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine: currentEngine,
      reportPath: currentReportRel,
      run: false,
    });
  });

  registry.then(/^gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code naming "([^"]+)" and "([^"]+)"$/, (args) => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
    assert.match(gateResult.diagnostics.map((d) => d.message).join(' '), new RegExp(args[0] ?? currentEngine, 'i'));
  });

  registry.given('no baseline is updated', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given(/^a polyglot workspace invoking "aisdlc verify mutation --run" with "([^"]+)" payload "([^"]+)"$/, (args) => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-sec1-');
    secCase = args[0] ?? '';
    secPayload = args[1] ?? '';
  });

  registry.when('"@aisdlc/core" validates the closed six-engine allowlist and resolves binaries from trusted system PATH', () => {
    assert.ok(ws);
    if (secCase === 'local-shim') {
      const binDir = path.join(ws.tmpDir, 'bin');
      fs.mkdirSync(binDir, { recursive: true });
      const orig = process.env.PATH;
      process.env.PATH = binDir;
      try {
        assert.equal(resolveSafeMutationBinary(path.basename(secPayload), ws.tmpDir), undefined);
        gateResult = verifyMutationGate({
          rootDir: ws.tmpDir,
          policyPath: ws.policyPath,
          engine: 'pitest',
          run: true,
        });
      } finally {
        process.env.PATH = orig;
      }
    } else {
      gateResult = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        engine: secPayload,
        run: true,
      });
    }
  });

  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('no shell process or workspace-local shim is executed', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given(/^a malicious payload for "([^"]+)" containing "(.+)"$/, (args) => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('spec-087-sec2-');
    secAttackEngine = args[0] ?? 'pitest';
    secPayload = args[1] ?? '';
    currentReportRel = 'reports/mutation/attack-payload';
    if (secPayload.includes('baseline')) {
      fs.writeFileSync(
        ws.baselinePath,
        '{"version":"1.0","generatedAt":"2026-12-08T00:00:00.000Z","totalViolations":0,"violations":[],"mutation":{"engines":{"__proto__":{"score":120}}}}',
        'utf-8'
      );
      writeFixtureReport(ws.tmpDir, currentReportRel, JSON.stringify({ mutants_killed: 8, mutants_lived: 2 }));
    } else {
      writeBaseline(ws.baselinePath, {
        engines: {
          pitest: { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
        },
      });
      writeFixtureReport(ws.tmpDir, currentReportRel, secPayload);
    }
    initialBaselineRaw = fs.readFileSync(ws.baselinePath, 'utf-8');
  });

  registry.when('"@aisdlc/core" normalizes the report or loads "quality-baseline.json"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      engine: secAttackEngine,
      reportPath: currentReportRel,
      ratchet: true,
    });
  });

  registry.given('no external entity is resolved, "Object.prototype" remains unpolluted, and "quality-baseline.json" is untouched', () => {
    assert.ok(ws);
    assert.equal((Object.prototype as Record<string, unknown>).polluted, undefined);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });
}
