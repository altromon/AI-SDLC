/**
 * Cites: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL, SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
 * Tags: @CHG-086 @FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { QualityBaseline } from '@aisdlc/core';
import {
  emitMutationGateJson,
  evaluateConditionalMutationGate,
  printMutationGateText,
  resolveMutationReportCandidate,
  runVerifyAll,
  runVerifyMutation,
} from '../src/commands/verify.js';

const ANSI_REGEX = /\u001b\[[0-9;]*m/;
const createdDirs: string[] = [];

function captureConsoleLog(fn: () => void): string {
  const originalLog = console.log;
  let output = '';
  console.log = (...args: unknown[]) => {
    output += args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ') + '\n';
  };
  try {
    fn();
  } finally {
    console.log = originalLog;
  }
  return output.trim();
}

function createCliWorkspace(): {
  rootDir: string;
  policyPath: string;
  baselinePath: string;
  reportPath: string;
} {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-cli-mut-'));
  createdDirs.push(rootDir);
  fs.mkdirSync(path.join(rootDir, 'reports/mutation'), { recursive: true });
  const policyPath = path.join(rootDir, 'quality-policy.yaml');
  const baselinePath = path.join(rootDir, 'quality-baseline.json');
  const reportPath = path.join(rootDir, 'reports/mutation/mutation.json');

  fs.writeFileSync(
    policyPath,
    [
      'version: "1.0"',
      'project: "CliMutationTest"',
      'enforcement_mode: "STRICT"',
      'ratchet_mode: true',
      'thresholds:',
      '  mutation_testing:',
      '    min_mutation_score: 50',
      '    break_on_regression: true',
      '    report_path: "reports/mutation/mutation.json"',
      '    incremental: true',
      '',
    ].join('\n'),
    'utf-8'
  );

  const baseline: QualityBaseline = {
    version: '1.0',
    generatedAt: '2026-12-08T00:00:00.000Z',
    totalViolations: 1,
    violations: [
      {
        signature: 'sig-cli-ast-1',
        file: 'packages/cli/src/legacy.ts',
        functionName: 'legacyCliFn',
        line: 14,
        metric: 'cyclomatic',
        value: 12,
        threshold: 10,
        message: 'Pre-existing CLI violation',
      },
    ],
    mutation: {
      score: 70,
      killed: 7,
      survived: 3,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 10,
      updatedAt: '2026-12-08T00:00:00.000Z',
    },
  };
  fs.writeFileSync(baselinePath, JSON.stringify(baseline, null, 2), 'utf-8');

  return { rootDir, policyPath, baselinePath, reportPath };
}

function writeReport(reportPath: string, killed: number, survived: number): void {
  const mutants = [
    ...Array.from({ length: killed }, (_, i) => ({ id: `k-${i}`, status: 'Killed' })),
    ...Array.from({ length: survived }, (_, i) => ({ id: `s-${i}`, status: 'Survived' })),
  ];
  fs.writeFileSync(
    reportPath,
    JSON.stringify({
      schemaVersion: '1',
      files: {
        'packages/core/src/engine.ts': { mutants },
      },
    }),
    'utf-8'
  );
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('@aisdlc/cli runVerifyMutation & runVerifyAll AISDLC007 Integration (FR-086-02)', () => {
  it('passes when mutation report meets baseline and emits clean JSON payload with gate="mutation"', () => {
    const { rootDir, policyPath, baselinePath, reportPath } = createCliWorkspace();
    writeReport(reportPath, 8, 2);

    let passed = false;
    const output = captureConsoleLog(() => {
      passed = runVerifyMutation({
        root: rootDir,
        policy: policyPath,
        baseline: baselinePath,
        report: reportPath,
        ratchet: true,
        json: true,
      });
    });

    expect(passed).toBe(true);
    expect(output).not.toMatch(ANSI_REGEX);
    const parsed = JSON.parse(output);
    expect(parsed.gate).toBe('mutation');
    expect(parsed.success).toBe(true);
    expect(parsed.exitCode).toBe(0);
    expect(parsed.score).toBe(80);
  });

  it('blocks with exitCode 1 and AISDLC007 diagnostics on score regression without mutating baseline', () => {
    const { rootDir, policyPath, baselinePath, reportPath } = createCliWorkspace();
    const beforeRaw = fs.readFileSync(baselinePath, 'utf-8');
    writeReport(reportPath, 5, 5);

    let passed = true;
    const output = captureConsoleLog(() => {
      passed = runVerifyMutation({
        root: rootDir,
        policy: policyPath,
        baseline: baselinePath,
        report: reportPath,
        ratchet: true,
        json: true,
      });
    });

    expect(passed).toBe(false);
    expect(output).not.toMatch(ANSI_REGEX);
    const parsed = JSON.parse(output);
    expect(parsed.gate).toBe('mutation');
    expect(parsed.success).toBe(false);
    expect(parsed.exitCode).toBe(1);
    expect(Array.isArray(parsed.diagnostics)).toBe(true);
    expect(parsed.diagnostics.some((d: { code?: string }) => d.code === 'AISDLC007')).toBe(true);
    expect(fs.readFileSync(baselinePath, 'utf-8')).toBe(beforeRaw);
  });

  it('persists updated mutation baseline with --update-baseline while preserving existing AST violations', () => {
    const { rootDir, policyPath, baselinePath, reportPath } = createCliWorkspace();
    writeReport(reportPath, 9, 1);

    const passed = runVerifyMutation({
      root: rootDir,
      policy: policyPath,
      baseline: baselinePath,
      report: reportPath,
      ratchet: true,
      updateBaseline: true,
      silent: true,
    });

    expect(passed).toBe(true);
    const persisted = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as QualityBaseline;
    expect(persisted.totalViolations).toBe(1);
    expect(persisted.violations).toHaveLength(1);
    expect(persisted.mutation?.score).toBe(90);
  });

  it('runVerifyAll skips AISDLC007 when no report exists and withMutation is false, and evaluates when report exists', () => {
    const { rootDir, reportPath } = createCliWorkspace();

    // 1. No report and no --with-mutation -> skips Stryker, does not create report, mutation gate skipped/passing
    const outputWithoutReport = captureConsoleLog(() => {
      runVerifyAll({ root: rootDir, json: true });
    });
    const parsedWithout = JSON.parse(outputWithoutReport);
    expect(fs.existsSync(reportPath)).toBe(false);
    if (parsedWithout.gates?.mutation) {
      expect(parsedWithout.gates.mutation.success).toBe(true);
      expect(parsedWithout.gates.mutation.state).toBe('SKIPPED');
    }

    // 2. Regression report present on disk -> runVerifyAll evaluates AISDLC007 and fails mutation gate
    writeReport(reportPath, 4, 6);
    const outputWithRegression = captureConsoleLog(() => {
      runVerifyAll({ root: rootDir, json: true });
    });
    const parsedWithRegression = JSON.parse(outputWithRegression);
    expect(parsedWithRegression.gates?.mutation).toBeDefined();
    expect(parsedWithRegression.gates.mutation.success).toBe(false);
    expect(parsedWithRegression.success).toBe(false);

    // 3. Explicit --with-mutation flag with missing report -> evaluates and blocks fail-closed
    fs.rmSync(reportPath, { force: true });
    const outputWithFlag = captureConsoleLog(() => {
      runVerifyAll({ root: rootDir, withMutation: true, json: true });
    });
    const parsedWithFlag = JSON.parse(outputWithFlag);
    expect(parsedWithFlag.gates?.mutation).toBeDefined();
    expect(parsedWithFlag.gates.mutation.success).toBe(false);
  });

  it('exercises CLI mutation formatting and conditional gate helpers directly', () => {
    const { rootDir, policyPath, reportPath } = createCliWorkspace();
    expect(resolveMutationReportCandidate(rootDir, policyPath)).toBe(reportPath);
    expect(evaluateConditionalMutationGate({ root: rootDir, policy: policyPath }, rootDir).state).toBe('SKIPPED');

    const sampleResult = {
      success: true,
      gate: 'AISDLC007' as const,
      state: 'GATE-PASSED' as const,
      score: 85,
      killed: 17,
      survived: 3,
      timeout: 0,
      noCoverage: 0,
      compileError: 0,
      ignored: 0,
      totalMutants: 20,
      packages: {},
      ratchetActive: true,
      baselineUpdated: false,
      reportPath,
      diagnostics: [],
    };
    const jsonOut = captureConsoleLog(() => emitMutationGateJson(sampleResult));
    expect(JSON.parse(jsonOut).score).toBe(85);
    const textOut = captureConsoleLog(() => printMutationGateText(sampleResult));
    expect(textOut).toContain('AISDLC007');
  });
});
