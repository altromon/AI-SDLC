import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { MutationEngineId, QualityBaseline } from '../../packages/core/src/index.js';

export interface Chg087Workspace {
  tmpDir: string;
  policyPath: string;
  baselinePath: string;
}

export interface EngineFixtureSpec {
  relPath: string;
  content: string;
  expected: {
    killed: number;
    survived: number;
    timeout: number;
    noCoverage: number;
    compileError: number;
    ignored: number;
    totalMutants: number;
    score: number;
  };
}

export const ENGINE_FIXTURES: Record<MutationEngineId, EngineFixtureSpec> = {
  'stryker-js': {
    relPath: 'reports/mutation/mutation.json',
    content: JSON.stringify({
      schemaVersion: '1',
      files: {
        'src/a.ts': {
          mutants: [
            { id: '1', status: 'Killed' },
            { id: '2', status: 'Killed' },
            { id: '3', status: 'Timeout' },
            { id: '4', status: 'Survived' },
            { id: '5', status: 'NoCoverage' },
            { id: '6', status: 'CompileError' },
            { id: '7', status: 'Ignored' },
          ],
        },
      },
    }),
    expected: { killed: 2, survived: 1, timeout: 1, noCoverage: 1, compileError: 1, ignored: 1, totalMutants: 5, score: 60 },
  },
  'stryker-net': {
    relPath: 'StrykerOutput/reports/mutation-report.json',
    content: JSON.stringify({
      schemaVersion: '1',
      files: {
        'src/Service.cs': {
          mutants: [
            { id: '1', status: 'Killed' },
            { id: '2', status: 'Killed' },
            { id: '3', status: 'Killed' },
            { id: '4', status: 'Survived' },
            { id: '5', status: 'Timeout' },
            { id: '6', status: 'CompileError' },
          ],
        },
      },
    }),
    expected: { killed: 3, survived: 1, timeout: 1, noCoverage: 0, compileError: 1, ignored: 0, totalMutants: 5, score: 80 },
  },
  pitest: {
    relPath: 'target/pit-reports/mutations.xml',
    content: `<mutations>
  <mutation status="KILLED"><mutatedClass>com.example.App</mutatedClass></mutation>
  <mutation status="KILLED"><mutatedClass>com.example.App</mutatedClass></mutation>
  <mutation status="TIMED_OUT"><mutatedClass>com.example.App</mutatedClass></mutation>
  <mutation status="SURVIVED"><mutatedClass>com.example.App</mutatedClass></mutation>
  <mutation status="NO_COVERAGE"><mutatedClass>com.example.App</mutatedClass></mutation>
  <mutation status="NON_VIABLE"><mutatedClass>com.example.App</mutatedClass></mutation>
  <mutation status="RUN_ERROR"><mutatedClass>com.example.App</mutatedClass></mutation>
</mutations>`,
    expected: { killed: 2, survived: 1, timeout: 1, noCoverage: 1, compileError: 1, ignored: 1, totalMutants: 5, score: 60 },
  },
  mutmut: {
    relPath: 'reports/mutation/mutmut.json',
    content: JSON.stringify({
      killed: 4,
      survived: 1,
      timeout: 0,
      no_tests: 0,
      compile_error: 1,
      skipped: 2,
    }),
    expected: { killed: 4, survived: 1, timeout: 0, noCoverage: 0, compileError: 1, ignored: 2, totalMutants: 5, score: 80 },
  },
  'cargo-mutants': {
    relPath: 'mutants.out/outcomes.json',
    content: JSON.stringify({
      outcomes: [
        { scenario: 'Baseline', summary: 'Success' },
        { scenario: { Mutant: { package: 'app', file: 'src/lib.rs' } }, summary: 'CaughtMutant' },
        { scenario: { Mutant: { package: 'app', file: 'src/lib.rs' } }, summary: 'CaughtMutant' },
        { scenario: { Mutant: { package: 'app', file: 'src/lib.rs' } }, summary: 'Timeout' },
        { scenario: { Mutant: { package: 'app', file: 'src/lib.rs' } }, summary: 'MissedMutant' },
        { scenario: { Mutant: { package: 'app', file: 'src/lib.rs' } }, summary: 'Unviable' },
        { scenario: { Mutant: { package: 'app', file: 'src/lib.rs' } }, summary: 'Skipped' },
      ],
    }),
    expected: { killed: 2, survived: 1, timeout: 1, noCoverage: 0, compileError: 1, ignored: 1, totalMutants: 4, score: 75 },
  },
  gremlins: {
    relPath: 'reports/mutation/gremlins.json',
    content: JSON.stringify({
      files: [
        {
          file_name: 'pkg/calc.go',
          mutations: [
            { status: 'KILLED' },
            { status: 'TIMED OUT' },
            { status: 'LIVED' },
            { status: 'NOT COVERED' },
            { status: 'NOT VIABLE' },
            { status: 'SKIPPED' },
          ],
        },
      ],
    }),
    expected: { killed: 1, survived: 1, timeout: 1, noCoverage: 1, compileError: 1, ignored: 1, totalMutants: 4, score: 50 },
  },
};

export function createChg087Workspace(prefix = 'chg-087-bdd-'): Chg087Workspace {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const policyPath = path.join(tmpDir, 'quality-policy.yaml');
  const baselinePath = path.join(tmpDir, 'quality-baseline.json');
  fs.writeFileSync(
    policyPath,
    [
      'version: "1.0"',
      'project: "CHG-087-BDD"',
      'enforcement_mode: "STRICT"',
      'ratchet_mode: true',
      'thresholds:',
      '  mutation_testing:',
      '    min_mutation_score: 50',
      '    break_on_regression: true',
      '    report_path: "reports/mutation/mutation.json"',
      '',
    ].join('\n'),
    'utf-8'
  );
  return { tmpDir, policyPath, baselinePath };
}

export function writeFixtureReport(tmpDir: string, relPath: string, content: string): string {
  const fullPath = path.join(tmpDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf-8');
  return fullPath;
}

export function writeBaseline(baselinePath: string, mutation?: QualityBaseline['mutation']): void {
  const payload: QualityBaseline = {
    version: '1.0',
    generatedAt: '2026-12-08T00:00:00.000Z',
    totalViolations: 2,
    violations: [
      {
        signature: 'sig-ast-001',
        file: 'packages/core/src/legacy.ts',
        functionName: 'legacyFnA',
        line: 10,
        metric: 'cyclomatic',
        value: 12,
        threshold: 10,
        message: 'Pre-existing AST violation A',
      },
      {
        signature: 'sig-ast-002',
        file: 'packages/cli/src/legacy.ts',
        functionName: 'legacyFnB',
        line: 24,
        metric: 'cognitive',
        value: 18,
        threshold: 15,
        message: 'Pre-existing AST violation B',
      },
    ],
    ...(mutation !== undefined ? { mutation } : {}),
  };
  fs.writeFileSync(baselinePath, JSON.stringify(payload, null, 2), 'utf-8');
}

export function cleanupChg087Workspace(tmpDir: string | null | undefined): void {
  if (tmpDir && fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
