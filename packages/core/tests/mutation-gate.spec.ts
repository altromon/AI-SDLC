/**
 * Cites: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET, SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
 * Tags: @CHG-086 @FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET @SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT @security
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  parseStrykerMutationReport,
  runStrykerMutation,
  verifyMutationGate,
  writeMutationBaseline,
  writeQualityBaseline,
  type MutationBaseline,
  type QualityBaseline,
  type QualityBaselineEntry,
} from '../src/index.js';

const createdDirs: string[] = [];

function makeTempWorkspace(prefix = 'ai-sdlc-mut-'): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  createdDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'reports/mutation'), { recursive: true });
  return dir;
}

function writePolicy(
  rootDir: string,
  opts: {
    ratchetMode?: boolean;
    minScore?: number;
    breakOnRegression?: boolean;
    reportPath?: string;
  } = {}
): string {
  const policyPath = path.join(rootDir, 'quality-policy.yaml');
  const content = [
    'version: "1.0"',
    'project: "MutationTest"',
    'enforcement_mode: "STRICT"',
    `ratchet_mode: ${opts.ratchetMode ?? true}`,
    'thresholds:',
    '  mutation_testing:',
    `    min_mutation_score: ${opts.minScore ?? 50}`,
    `    break_on_regression: ${opts.breakOnRegression ?? true}`,
    `    report_path: "${opts.reportPath ?? 'reports/mutation/mutation.json'}"`,
    '    incremental: true',
    '    packages:',
    '      - "packages/core"',
    '      - "packages/cli"',
    '      - "packages/mcp"',
    '',
  ].join('\n');
  fs.writeFileSync(policyPath, content, 'utf-8');
  return policyPath;
}

function writeBaselineFixture(rootDir: string, mutation?: Partial<MutationBaseline> | Record<string, unknown>): string {
  const baselinePath = path.join(rootDir, 'quality-baseline.json');
  const entries: QualityBaselineEntry[] = [
    {
      signature: 'sig-001',
      file: 'packages/core/src/a.ts',
      functionName: 'legacyA',
      line: 12,
      metric: 'cyclomatic',
      value: 11,
      threshold: 10,
      message: 'Legacy complexity',
    },
    {
      signature: 'sig-002',
      file: 'packages/cli/src/b.ts',
      functionName: 'legacyB',
      line: 30,
      metric: 'cognitive',
      value: 16,
      threshold: 15,
      message: 'Legacy cognitive',
    },
  ];
  const payload: Record<string, unknown> = {
    version: '1.0',
    generatedAt: '2026-12-08T00:00:00.000Z',
    totalViolations: entries.length,
    violations: entries,
  };
  if (mutation !== undefined) {
    payload.mutation = mutation;
  }
  fs.writeFileSync(baselinePath, JSON.stringify(payload, null, 2), 'utf-8');
  return baselinePath;
}

function buildMultiPackageReport(statuses: {
  core: string[];
  cli: string[];
  mcp: string[];
}): string {
  return JSON.stringify({
    schemaVersion: '1',
    thresholds: { high: 80, low: 60 },
    files: {
      'packages/core/src/verifiers/mutation-gate.ts': {
        mutants: statuses.core.map((status, i) => ({ id: `c-${i}`, status })),
      },
      'packages/cli/src/commands/verify.ts': {
        mutants: statuses.cli.map((status, i) => ({ id: `l-${i}`, status })),
      },
      'packages/mcp/src/server.ts': {
        mutants: statuses.mcp.map((status, i) => ({ id: `m-${i}`, status })),
      },
    },
  });
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('parseStrykerMutationReport (FR-086-01)', () => {
  it('computes exact score formula across packages/core, packages/cli, and packages/mcp excluding non-scored statuses', () => {
    // Scored: 5 Killed + 1 Timeout + 2 Survived + 2 NoCoverage = 10 scored -> (5 + 1) / 10 * 100 = 60
    // Non-scored: 1 CompileError, 1 RuntimeError, 1 Ignored, 1 Pending (excluded from denominator)
    const raw = buildMultiPackageReport({
      core: ['Killed', 'Killed', 'Timeout', 'Survived', 'CompileError'],
      cli: ['Killed', 'Killed', 'NoCoverage', 'RuntimeError', 'Ignored'],
      mcp: ['Killed', 'Survived', 'NoCoverage', 'Pending'],
    });

    const parsed = parseStrykerMutationReport(raw);
    expect(parsed.killed).toBe(5);
    expect(parsed.timeout).toBe(1);
    expect(parsed.survived).toBe(2);
    expect(parsed.noCoverage).toBe(2);
    expect(parsed.compileError).toBe(1);
    expect(parsed.ignored).toBe(1);
    expect(parsed.score).toBeCloseTo(60, 5);
    expect(parsed.packages?.['packages/core']).toBeDefined();
    expect(parsed.packages?.['packages/cli']).toBeDefined();
    expect(parsed.packages?.['packages/mcp']).toBeDefined();
    expect(parsed.packages?.['packages/core']?.score).toBeCloseTo(75, 5);
  });

  it('fails closed when scoredMutants === 0 (all CompileError / Ignored / empty)', () => {
    const raw = JSON.stringify({
      schemaVersion: '1',
      files: {
        'packages/core/src/a.ts': {
          mutants: [{ status: 'CompileError' }, { status: 'Ignored' }, { status: 'Pending' }],
        },
      },
    });
    expect(() => parseStrykerMutationReport(raw)).toThrow(/AISDLC007|scored|mutant/i);
  });

  it('rejects malformed JSON syntax and missing files object', () => {
    expect(typeof parseStrykerMutationReport).toBe('function');
    expect(() => parseStrykerMutationReport('{not-json')).toThrow();
    expect(() => parseStrykerMutationReport(JSON.stringify({ schemaVersion: '1' }))).toThrow();
    expect(() => parseStrykerMutationReport(JSON.stringify({ files: null }))).toThrow();
  });

  it('rejects unknown mutant status values fail-closed', () => {
    expect(typeof parseStrykerMutationReport).toBe('function');
    const raw = JSON.stringify({
      files: {
        'packages/core/src/a.ts': { mutants: [{ status: 'UnknownStatus' }] },
      },
    });
    expect(() => parseStrykerMutationReport(raw)).toThrow(/status|UnknownStatus/i);
  });

  it('@security rejects __proto__, constructor, and prototype keys without polluting Object.prototype', () => {
    expect(typeof parseStrykerMutationReport).toBe('function');
    const payloads = [
      '{"__proto__":{"polluted":true},"files":{"packages/core/src/a.ts":{"mutants":[{"status":"Killed"}]}}}',
      '{"constructor":{"prototype":{"polluted":true}},"files":{"packages/core/src/a.ts":{"mutants":[{"status":"Killed"}]}}}',
      '{"files":{"prototype":{"mutants":[{"status":"Killed"}]}}}',
    ];
    for (const payload of payloads) {
      expect(() => parseStrykerMutationReport(payload)).toThrow();
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    }
  });
});

describe('verifyMutationGate & Non-Destructive Baseline Persistence (FR-086-01)', () => {
  it('passes nominal ratchet evaluation and preserves AST violations on --update-baseline', () => {
    const rootDir = makeTempWorkspace();
    const policyPath = writePolicy(rootDir, { ratchetMode: true, minScore: 60 });
    const baselinePath = writeBaselineFixture(rootDir, {
      score: 70,
      killed: 7,
      survived: 3,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 10,
      updatedAt: '2026-12-08T00:00:00.000Z',
    });
    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(
      reportPath,
      buildMultiPackageReport({
        core: ['Killed', 'Killed', 'Killed', 'Survived'],
        cli: ['Killed', 'Killed', 'Killed'],
        mcp: ['Killed', 'Killed', 'Survived'],
      }),
      'utf-8'
    );

    const result = verifyMutationGate({
      rootDir,
      policyPath,
      baselinePath,
      reportPath,
      ratchet: true,
      updateBaseline: true,
    });

    expect(result.success).toBe(true);
    expect(result.gate).toBe('AISDLC007');
    expect(result.state).toBe('GATE-PASSED');
    expect(result.score).toBe(80);
    expect(result.baselineUpdated).toBe(true);
    expect(result.ratchetActive).toBe(true);

    const persisted = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as QualityBaseline;
    expect(persisted.totalViolations).toBe(2);
    expect(persisted.violations).toHaveLength(2);
    expect(persisted.mutation?.score).toBe(80);
  });

  it('blocks with AISDLC007 when current score regresses below baseline.mutation.score and leaves baseline untouched', () => {
    const rootDir = makeTempWorkspace();
    const policyPath = writePolicy(rootDir, { ratchetMode: true, minScore: 50 });
    const baselinePath = writeBaselineFixture(rootDir, {
      score: 80,
      killed: 8,
      survived: 2,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 10,
      updatedAt: '2026-12-08T00:00:00.000Z',
    });
    const beforeRaw = fs.readFileSync(baselinePath, 'utf-8');
    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(
      reportPath,
      buildMultiPackageReport({
        core: ['Killed', 'Survived', 'Survived'],
        cli: ['Killed', 'Killed', 'Survived'],
        mcp: ['Killed', 'Killed', 'Killed', 'Survived'],
      }),
      'utf-8'
    );

    const result = verifyMutationGate({
      rootDir,
      policyPath,
      baselinePath,
      reportPath,
      updateBaseline: true,
    });

    expect(result.success).toBe(false);
    expect(result.state).toBe('GATE-BLOCKED');
    expect(result.baselineUpdated).toBe(false);
    const diag = result.diagnostics.find((d) => d.code === 'AISDLC007');
    expect(diag).toBeDefined();
    expect(diag?.currentScore).toBe(60);
    expect(diag?.baselineScore).toBe(80);
    expect(diag?.delta).toBeLessThan(0);
    expect(fs.readFileSync(baselinePath, 'utf-8')).toBe(beforeRaw);
  });

  it('blocks with AISDLC007 when current score violates min_mutation_score floor', () => {
    const rootDir = makeTempWorkspace();
    const policyPath = writePolicy(rootDir, { ratchetMode: false, breakOnRegression: false, minScore: 75 });
    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(
      reportPath,
      buildMultiPackageReport({
        core: ['Killed', 'Survived'],
        cli: ['Killed', 'Survived'],
        mcp: ['Killed', 'Survived'],
      }),
      'utf-8'
    );

    const result = verifyMutationGate({ rootDir, policyPath, reportPath });
    expect(result.success).toBe(false);
    expect(result.state).toBe('GATE-BLOCKED');
    expect(result.diagnostics.some((d) => d.code === 'AISDLC007' && d.minScore === 75)).toBe(true);
  });

  it('enforces ratchet precedence: options.ratchet=false disables; policy.ratchet_mode overrides break_on_regression=false', () => {
    const rootDir = makeTempWorkspace();
    const policyPath = writePolicy(rootDir, { ratchetMode: true, breakOnRegression: false, minScore: 40 });
    const baselinePath = writeBaselineFixture(rootDir, {
      score: 90,
      killed: 9,
      survived: 1,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 10,
      updatedAt: '2026-12-08T00:00:00.000Z',
    });
    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(
      reportPath,
      buildMultiPackageReport({
        core: ['Killed', 'Survived'],
        cli: ['Killed', 'Killed'],
        mcp: ['Killed', 'Survived'],
      }),
      'utf-8'
    );

    const blockedByPolicyRatchet = verifyMutationGate({ rootDir, policyPath, baselinePath, reportPath });
    expect(blockedByPolicyRatchet.ratchetActive).toBe(true);
    expect(blockedByPolicyRatchet.success).toBe(false);

    const disabledByOption = verifyMutationGate({
      rootDir,
      policyPath,
      baselinePath,
      reportPath,
      ratchet: false,
    });
    expect(disabledByOption.ratchetActive).toBe(false);
    expect(disabledByOption.success).toBe(true);
  });

  it('fails closed with AISDLC007 when report is missing or baseline.mutation.score is non-finite / out of [0, 100]', () => {
    const rootDir = makeTempWorkspace();
    const policyPath = writePolicy(rootDir, { ratchetMode: true, minScore: 50 });

    const missingRes = verifyMutationGate({
      rootDir,
      policyPath,
      reportPath: path.join(rootDir, 'reports/mutation/does-not-exist.json'),
    });
    expect(missingRes.success).toBe(false);
    expect(missingRes.state).toBe('GATE-BLOCKED');
    expect(missingRes.diagnostics.some((d) => d.code === 'AISDLC007')).toBe(true);

    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(
      reportPath,
      buildMultiPackageReport({ core: ['Killed'], cli: ['Killed'], mcp: ['Killed'] }),
      'utf-8'
    );
    for (const badScore of [-1, 101, 'NaN', null]) {
      const baselinePath = writeBaselineFixture(rootDir, {
        score: badScore,
        killed: 1,
        survived: 0,
        timeout: 0,
        noCoverage: 0,
        totalMutants: 1,
        updatedAt: '2026-12-08T00:00:00.000Z',
      });
      const badBaselineRes = verifyMutationGate({ rootDir, policyPath, baselinePath, reportPath, ratchet: true });
      expect(badBaselineRes.success).toBe(false);
      expect(badBaselineRes.state).toBe('GATE-BLOCKED');
    }
  });

  it('symmetrically preserves existing mutation block when writeQualityBaseline writes AST violations', () => {
    const rootDir = makeTempWorkspace();
    const baselinePath = writeBaselineFixture(rootDir, {
      score: 77.5,
      killed: 31,
      survived: 9,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 40,
      updatedAt: '2026-12-08T00:00:00.000Z',
    });

    const newEntries: QualityBaselineEntry[] = [
      {
        signature: 'sig-new-001',
        file: 'packages/core/src/new.ts',
        functionName: 'fnNew',
        line: 5,
        metric: 'cyclomatic',
        value: 12,
        threshold: 10,
        message: 'Updated AST violation',
      },
    ];
    const written = writeQualityBaseline(baselinePath, newEntries);
    expect(written.totalViolations).toBe(1);
    expect(written.mutation?.score).toBe(77.5);

    const persisted = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as QualityBaseline;
    expect(persisted.totalViolations).toBe(1);
    expect(persisted.mutation?.score).toBe(77.5);
  });
});

describe('SEC-REQ-086-01 Security Mitigations (@security)', () => {
  it('spawns process.execPath directly with workspace-confined stryker JS entrypoint, shell: false, and positional config', () => {
    const rootDir = makeTempWorkspace();
    const strykerBin = path.join(rootDir, 'node_modules/@stryker-mutator/core/bin/stryker');
    const captureFile = path.join(rootDir, 'reports/mutation/captured-argv.json');
    fs.mkdirSync(path.dirname(strykerBin), { recursive: true });
    fs.writeFileSync(
      strykerBin,
      [
        "const fs = require('node:fs');",
        `fs.writeFileSync(${JSON.stringify(captureFile)}, JSON.stringify({ execPath: process.execPath, argv: process.argv }), 'utf-8');`,
      ].join('\n'),
      'utf-8'
    );
    const configPath = path.join(rootDir, 'stryker.config.mjs');
    fs.writeFileSync(configPath, 'export default {};\n', 'utf-8');

    const res = runStrykerMutation({
      rootDir,
      configPath: 'stryker.config.mjs',
      mutate: 'packages/core/src/**/*.ts,!packages/core/src/**/*.spec.ts',
      incremental: true,
      run: true,
    });

    expect(res.ok).toBe(true);
    expect(res.exitCode).toBe(0);
    expect(fs.existsSync(captureFile)).toBe(true);
    const captured = JSON.parse(fs.readFileSync(captureFile, 'utf-8')) as { execPath: string; argv: string[] };
    expect(captured.execPath.toLowerCase()).toBe(process.execPath.toLowerCase());
    expect(captured.argv[1]).toContain(path.join('@stryker-mutator', 'core', 'bin', 'stryker'));
    expect(captured.argv[2]).toBe('run');
    expect(captured.argv[3]).toContain('stryker.config.mjs');
    expect(captured.argv).not.toContain('--config');
    expect(captured.argv).toContain('--incremental');
  });

  it('rejects malicious --mutate segments (leading - or /, .., shell metacharacters, empty segments)', () => {
    const rootDir = makeTempWorkspace();
    const strykerBin = path.join(rootDir, 'node_modules/@stryker-mutator/core/bin/stryker');
    const sentinelFile = path.join(rootDir, 'reports/mutation/should-not-run.txt');
    fs.mkdirSync(path.dirname(strykerBin), { recursive: true });
    fs.writeFileSync(
      strykerBin,
      `require('node:fs').writeFileSync(${JSON.stringify(sentinelFile)}, 'RAN', 'utf-8');\n`,
      'utf-8'
    );

    const maliciousPayloads = [
      'packages/core/src/**/*.ts; rm -rf /',
      '$(whoami)',
      '--exec=malicious',
      '!-flag',
      '/etc/passwd',
      '!/etc/passwd',
      '../../outside/**/*.ts',
      'packages/core/src/**/*.ts,,packages/cli/src/**/*.ts',
      'packages/core/src/**/*.ts,',
      '{..}/{..}/outside.ts',
      'src/.git/config',
      'src/{.GIT}/hooks/pre-commit',
      '',
    ];

    for (const payload of maliciousPayloads) {
      const res = runStrykerMutation({ rootDir, mutate: payload, run: true });
      expect(res.ok).toBe(false);
    }
    expect(fs.existsSync(sentinelFile)).toBe(false);
  });

  it('confines --policy, --report, --baseline, --config, and policy.mutation_testing.report_path against traversal, symlinks, and .git/', () => {
    const rootDir = makeTempWorkspace();
    const policyPath = writePolicy(rootDir, { ratchetMode: true, minScore: 50 });
    const outsideFile = path.join(os.tmpdir(), `outside-sec-086-${Date.now()}.json`);
    fs.writeFileSync(outsideFile, '{"files":{}}', 'utf-8');

    try {
      const traversalCases = [
        verifyMutationGate({ rootDir, policyPath: '../../outside-policy.yaml' }),
        verifyMutationGate({ rootDir, policyPath, reportPath: '../../etc/passwd' }),
        verifyMutationGate({ rootDir, policyPath, baselinePath: '../../outside-baseline.json', updateBaseline: true }),
        verifyMutationGate({ rootDir, policyPath, configPath: '../../outside/stryker.config.mjs', run: true }),
        verifyMutationGate({ rootDir, policyPath, baselinePath: '.git/hooks/pre-commit', updateBaseline: true }),
        verifyMutationGate({ rootDir, policyPath, reportPath: '.GIT/config' }),
      ];

      for (const res of traversalCases) {
        expect(res.success).toBe(false);
        expect(res.state).toBe('GATE-BLOCKED');
      }

      // Policy report_path traversal
      const evilPolicyPath = writePolicy(rootDir, { reportPath: '../../outside-report.json' });
      const evilPolicyRes = verifyMutationGate({ rootDir, policyPath: evilPolicyPath });
      expect(evilPolicyRes.success).toBe(false);
      expect(evilPolicyRes.state).toBe('GATE-BLOCKED');

      // writeMutationBaseline direct .git confinement
      expect(() =>
        writeMutationBaseline(path.join(rootDir, '.git/quality-baseline.json'), rootDir, {
          score: 80,
          killed: 8,
          survived: 2,
          timeout: 0,
          noCoverage: 0,
          totalMutants: 10,
          updatedAt: '2026-12-08T00:00:00.000Z',
        })
      ).toThrow();

      // Symlink escape if platform supports symlink creation
      const symlinkReport = path.join(rootDir, 'reports/mutation/symlink-escape.json');
      let symlinkCreated = false;
      try {
        fs.symlinkSync(outsideFile, symlinkReport);
        symlinkCreated = true;
      } catch {
        symlinkCreated = false;
      }
      if (symlinkCreated) {
        const symRes = verifyMutationGate({ rootDir, policyPath, reportPath: symlinkReport });
        expect(symRes.success).toBe(false);
        expect(symRes.state).toBe('GATE-BLOCKED');
      }
    } finally {
      if (fs.existsSync(outsideFile)) fs.rmSync(outsideFile, { force: true });
    }
  });
});

describe('Mutation Gate Internal Helpers Unit Coverage (TSK-086-01)', () => {
  it('exercises confinement, validation, tally, baseline, and threshold helpers directly', async () => {
    const mg = await import('../src/verifiers/mutation-gate.js');
    const qg = await import('../src/verifiers/quality-gate.js');
    const rootDir = makeTempWorkspace();
    const realRoot = fs.realpathSync(rootDir);

    expect(mg.isValidMutationScore(75.5)).toBe(true);
    expect(mg.isValidMutationScore(105)).toBe(false);
    expect(mg.isWithinRealRoot(path.join(realRoot, 'a.ts'), realRoot)).toBe(true);
    expect(mg.resolveCanonicalCandidate(path.join(realRoot, 'new-sub/file.json'), false)).toContain(realRoot);
    expect(mg.confineWorkspacePath('reports/mutation/mutation.json', rootDir)).toContain(realRoot);
    expect(mg.validateMutatePatterns('packages/core/src/**/*.ts,!packages/core/src/**/*.spec.ts')).toHaveLength(2);
    expect(mg.parseSafeJsonObject('{"ok":true}', 'test')).toEqual({ ok: true });

    const totals = { killed: 0, survived: 0, timeout: 0, noCoverage: 0, compileError: 0, ignored: 0 };
    const pkg = { killed: 0, survived: 0, timeout: 0, noCoverage: 0, compileError: 0, ignored: 0 };
    mg.tallyFileMutants({ mutants: [{ status: 'Killed' }, { status: 'Survived' }] }, totals, pkg);
    const byPkg = new Map([['packages/core', pkg]]);
    expect(mg.buildPackageScores(byPkg)['packages/core']?.score).toBe(50);

    const strykerBin = path.join(rootDir, 'node_modules/@stryker-mutator/core/bin/stryker');
    fs.mkdirSync(path.dirname(strykerBin), { recursive: true });
    fs.writeFileSync(strykerBin, '// stub\n', 'utf-8');
    fs.writeFileSync(path.join(rootDir, 'stryker.config.mjs'), 'export default {};\n', 'utf-8');
    expect(mg.buildStrykerSpawnArgs({ rootDir, incremental: true }, realRoot)).toContain('--incremental');

    const tmpJson = path.join(rootDir, 'atomic-test.json');
    mg.atomicRenameJsonFile(tmpJson, { version: '1.0', totalViolations: 0, violations: [] });
    expect(mg.readExistingQualityBaseline(tmpJson)?.version).toBe('1.0');

    const blocked = mg.buildBlockedMutationResult(tmpJson, true, [{ code: 'AISDLC007', severity: 'error', message: 'err' }]);
    expect(blocked.state).toBe('GATE-BLOCKED');

    const summary = {
      score: 60, killed: 6, survived: 4, timeout: 0, noCoverage: 0, compileError: 0, ignored: 0,
      totalMutants: 10, packages: {}, updatedAt: '2026-12-08T00:00:00.000Z',
    };
    expect(mg.evaluateMutationThresholds(summary, true, 70, 65)).toHaveLength(2);

    const policyPath = writePolicy(rootDir, { ratchetMode: true, minScore: 50 });
    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(reportPath, buildMultiPackageReport({ core: ['Killed'], cli: ['Killed'], mcp: ['Killed'] }), 'utf-8');
    const inputs = mg.resolveMutationGateInputs({ rootDir, policyPath, reportPath }, realRoot);
    const evalRes = mg.evaluateMutationReportFile({ rootDir, policyPath, reportPath }, realRoot, inputs);
    expect(evalRes.success).toBe(true);

    const policy = qg.createDefaultQualityPolicy();
    qg.applyMutationTestingThresholds(policy, { min_mutation_score: 65, break_on_regression: true });
    expect(policy.mutation_testing?.min_mutation_score).toBe(65);
    const baseFile = writeBaselineFixture(rootDir, {
      score: 72, killed: 72, survived: 28, timeout: 0, noCoverage: 0, totalMutants: 100, updatedAt: '2026-12-08T00:00:00.000Z',
    });
    expect(qg.readPreservedMutationBlock(baseFile)?.score).toBe(72);
  });

  it('@security fails closed with AISDLC007 on invalid min_mutation_score (NaN, Infinity, -1, 101, null)', () => {
    const rootDir = makeTempWorkspace();
    const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');
    fs.writeFileSync(
      reportPath,
      buildMultiPackageReport({ core: ['Killed'], cli: ['Killed'], mcp: ['Killed'] }),
      'utf-8'
    );

    const invalidYamlValues = ['.nan', '.inf', '-1', '101', 'null'];
    for (const badVal of invalidYamlValues) {
      const policyPath = path.join(rootDir, `bad-policy-${badVal.replace(/[^a-z0-9]/gi, '_')}.yaml`);
      fs.writeFileSync(
        policyPath,
        [
          'version: "1.0"',
          'project: "InvalidMinScore"',
          'enforcement_mode: "STRICT"',
          'ratchet_mode: false',
          'thresholds:',
          '  mutation_testing:',
          `    min_mutation_score: ${badVal}`,
          '    report_path: "reports/mutation/mutation.json"',
          '',
        ].join('\n'),
        'utf-8'
      );
      const res = verifyMutationGate({ rootDir, policyPath, reportPath, ratchet: false });
      expect(res.success).toBe(false);
      expect(res.state).toBe('GATE-BLOCKED');
      expect(res.diagnostics.some((d) => d.code === 'AISDLC007' && /min_mutation_score/i.test(d.message))).toBe(true);
    }
  });

  it('validates normalizeMutationReport input type guard and unrecognized gremlins schema', async () => {
    const mn = await import('../src/verifiers/mutation-normalizers.js');
    expect(() => mn.normalizeMutationReport('stryker-js', null as unknown as string)).toThrow(
      `AISDLC007: stryker-js report exceeds ${mn.MAX_MUTATION_REPORT_BYTES} byte limit`
    );
    expect(() => mn.normalizeMutationReport('gremlins', '{"not":"gremlins"}')).toThrow(
      'AISDLC007: Unrecognized gremlins JSON report schema'
    );
  });
});
