/**
 * Cites: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET, FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR, SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
 * Tags: @CHG-087 @FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  evaluateConditionalMutationGate,
  resolveMutationReportOrLog,
  runVerifyMutation,
} from '../src/commands/verify.js';
import { runDoctor } from '../src/commands/doctor.js';

const createdDirs: string[] = [];

function makeCliPolyglotWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-cli-poly-'));
  createdDirs.push(dir);
  fs.writeFileSync(
    path.join(dir, 'quality-policy.yaml'),
    [
      'version: "1.0"',
      'project: "CliPolyglotTest"',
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
  return dir;
}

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

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('@aisdlc/cli polyglot verify mutation & verify all (FR-087-02)', () => {
  it('supports --engine override and emits per-engine JSON and text output', () => {
    const dir = makeCliPolyglotWorkspace();
    fs.mkdirSync(path.join(dir, 'target/pit-reports'), { recursive: true });
    const pitReport = path.join(dir, 'target/pit-reports/mutations.xml');
    fs.writeFileSync(
      pitReport,
      '<mutations><mutation status="KILLED"/><mutation status="KILLED"/><mutation status="SURVIVED"/></mutations>',
      'utf-8'
    );

    let passed = false;
    const jsonOut = captureConsoleLog(() => {
      passed = runVerifyMutation({
        root: dir,
        engine: 'pitest',
        report: pitReport,
        json: true,
      });
    });

    expect(passed).toBe(true);
    const parsed = JSON.parse(jsonOut);
    expect(parsed.gate).toBe('mutation');
    expect(parsed.engine).toBe('pitest');
    expect(Array.isArray(parsed.engines)).toBe(true);
    expect(parsed.engines).toHaveLength(1);
    expect(parsed.engines[0].engine).toBe('pitest');
    expect(parsed.engines[0].score).toBeCloseTo(66.6666, 2);

    const textOut = captureConsoleLog(() => {
      runVerifyMutation({
        root: dir,
        engine: 'pitest',
        report: pitReport,
      });
    });
    expect(textOut).toContain('pitest');
    expect(textOut).toContain('PASS');
  });

  it('rejects unknown --engine values fail-closed', () => {
    const dir = makeCliPolyglotWorkspace();
    let passed = true;
    const out = captureConsoleLog(() => {
      passed = runVerifyMutation({
        root: dir,
        engine: 'invalid-engine',
        json: true,
      });
    });
    expect(passed).toBe(false);
    const parsed = JSON.parse(out);
    expect(parsed.state).toBe('GATE-BLOCKED');
  });

  it('evaluateConditionalMutationGate skips when no native reports exist and aggregates partial reports without failing on missing sibling reports', () => {
    const dir = makeCliPolyglotWorkspace();
    fs.writeFileSync(path.join(dir, 'go.mod'), 'module example.com/app\n', 'utf-8');
    fs.writeFileSync(path.join(dir, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');

    expect(evaluateConditionalMutationGate({}, dir)).toEqual({
      success: true,
      state: 'SKIPPED',
    });

    // Only gremlins has a pre-existing report; cargo-mutants does NOT.
    fs.mkdirSync(path.join(dir, 'reports/mutation'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'reports/mutation/gremlins.json'),
      JSON.stringify({ mutants_killed: 4, mutants_lived: 1 }),
      'utf-8'
    );

    const partial = evaluateConditionalMutationGate({}, dir);
    expect(partial.success).toBe(true);
    expect(partial.state).toBe('GATE-PASSED');

    // Add a failing cargo-mutants report (20% < 50% min_mutation_score) -> combined must block
    fs.mkdirSync(path.join(dir, 'mutants.out'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'mutants.out/outcomes.json'),
      JSON.stringify({
        outcomes: [
          { scenario: { Mutant: {} }, summary: 'CaughtMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
        ],
      }),
      'utf-8'
    );
    const combinedFail = evaluateConditionalMutationGate({}, dir);
    expect(combinedFail.success).toBe(false);
    expect(combinedFail.state).toBe('GATE-BLOCKED');
  });

  it('evaluateConditionalMutationGate prints AISDLC007 diagnostics unless silent or json', () => {
    const dir = makeCliPolyglotWorkspace();
    fs.writeFileSync(path.join(dir, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');
    fs.mkdirSync(path.join(dir, 'mutants.out'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'mutants.out/outcomes.json'),
      JSON.stringify({
        outcomes: [
          { scenario: { Mutant: {} }, summary: 'CaughtMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
          { scenario: { Mutant: {} }, summary: 'MissedMutant' },
        ],
      }),
      'utf-8'
    );

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = evaluateConditionalMutationGate({}, dir, false);
    expect(res.success).toBe(false);
    expect(logSpy.mock.calls.map((c) => String(c[0])).join('\n')).toContain('Mutation Testing Gate (AISDLC007) BLOCKED');

    logSpy.mockClear();
    evaluateConditionalMutationGate({}, dir, true);
    expect(logSpy).not.toHaveBeenCalled();

    logSpy.mockClear();
    evaluateConditionalMutationGate({ json: true }, dir, false);
    expect(logSpy).not.toHaveBeenCalled();

    expect(resolveMutationReportOrLog(dir, undefined, true)).toContain('mutation.json');
    expect(resolveMutationReportOrLog(dir, '../escape.yaml', false)).toBeNull();
    expect(logSpy.mock.calls.map((c) => String(c[0])).join('\n')).toContain('[AISDLC007]');
    logSpy.mockRestore();
  });

  it('runDoctor --json includes mutation_tools category for detected stacks', async () => {
    const dir = makeCliPolyglotWorkspace();
    fs.writeFileSync(path.join(dir, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await runDoctor({ rootDir: dir, json: true, timeout: 1000 });
      const jsonCall = logSpy.mock.calls.find((c) => {
        try {
          const p = JSON.parse(String(c[0]));
          return Array.isArray(p?.categories);
        } catch {
          return false;
        }
      });
      expect(jsonCall).toBeDefined();
      const report = JSON.parse(String(jsonCall![0]));
      expect(report.categories.some((c: { category: string }) => c.category === 'mutation_tools')).toBe(true);
    } finally {
      logSpy.mockRestore();
      errSpy.mockRestore();
    }
  });

  it('generated project CI/CD templates install missing polyglot mutation tools and run verify mutation --incremental --ratchet', () => {
    const repoRoot = path.resolve(process.cwd());
    const templates = [
      'templates/ci/github-workflows/ci.yml',
      'templates/ci/.gitlab-ci.yml',
      'templates/ci/azure-pipelines.yml',
      'templates/ci/bitbucket-pipelines.yml',
    ];
    for (const rel of templates) {
      const content = fs.readFileSync(path.join(repoRoot, rel), 'utf-8');
      expect(content).toContain('verify mutation --incremental --ratchet');
      expect(content).toContain('dotnet-stryker');
      expect(content).toContain('mutmut');
      expect(content).toContain('cargo-mutants');
      expect(content).toContain('gremlins');
    }
  });
});
