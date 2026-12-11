/**
 * Cites: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET, FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR, SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
 * Tags: @CHG-087 @FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET @SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  resolveEngineBaselineScore,
  validatePerEngineBaselines,
  verifyMutationGate,
  writePerEngineMutationBaseline,
  type MutationBaseline,
  type MutationReportSummary,
  type QualityBaseline,
} from '../src/index.js';

const createdDirs: string[] = [];

function makePolyglotWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-poly-gate-'));
  createdDirs.push(dir);
  fs.writeFileSync(
    path.join(dir, 'quality-policy.yaml'),
    [
      'version: "1.0"',
      'project: "PolyglotGateTest"',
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

function makeSummary(score: number, killed: number, survived: number): MutationReportSummary {
  return {
    score,
    killed,
    survived,
    timeout: 0,
    noCoverage: 0,
    compileError: 0,
    ignored: 0,
    totalMutants: killed + survived,
    packages: {},
    updatedAt: '2026-12-10T00:00:00.000Z',
  };
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('validatePerEngineBaselines & resolveEngineBaselineScore (FR-087-01 / SEC-REQ-087-02)', () => {
  it('rejects empty engines object, unknown engine keys, prototype keys, and out-of-range scores', () => {
    expect(() => validatePerEngineBaselines({ engines: {} })).toThrow(/AISDLC007/);
    expect(() =>
      validatePerEngineBaselines({
        engines: {
          bogus: { score: 80, killed: 8, survived: 2, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-10T00:00:00.000Z' },
        },
      })
    ).toThrow(/AISDLC007/);
    expect(() =>
      validatePerEngineBaselines({
        engines: {
          pitest: { score: 105, killed: 8, survived: 2, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-10T00:00:00.000Z' },
        },
      })
    ).toThrow(/AISDLC007/);
    expect(() =>
      validatePerEngineBaselines({
        engines: {
          pitest: {
            score: 80,
            killed: 8,
            survived: 2,
            timeout: 0,
            noCoverage: 0,
            totalMutants: 10,
            packages: { core: { score: -1, totalMutants: 10 } },
            updatedAt: '2026-12-10T00:00:00.000Z',
          },
        },
      })
    ).toThrow(/AISDLC007/);
  });

  it('resolves legacy top-level score strictly for stryker-js and fails closed on conflicting stryker-js scores', () => {
    const legacyOnly: MutationBaseline = {
      score: 75,
      killed: 3,
      survived: 1,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 4,
      updatedAt: '2026-12-08T00:00:00.000Z',
    };
    expect(resolveEngineBaselineScore(legacyOnly, 'stryker-js')).toBe(75);
    expect(resolveEngineBaselineScore(legacyOnly, 'pitest')).toBeUndefined();

    const conflict: MutationBaseline = {
      ...legacyOnly,
      engines: {
        'stryker-js': {
          score: 60,
          killed: 3,
          survived: 2,
          timeout: 0,
          noCoverage: 0,
          totalMutants: 5,
          updatedAt: '2026-12-10T00:00:00.000Z',
        },
      },
    };
    expect(() => resolveEngineBaselineScore(conflict, 'stryker-js')).toThrow(/Conflicting/i);
  });
});

describe('writePerEngineMutationBaseline & multi-engine verifyMutationGate (FR-087-01 / FR-087-02)', () => {
  it('omits top-level legacy score when stryker-js is absent and preserves violations + sibling engines', () => {
    const dir = makePolyglotWorkspace();
    const baselinePath = path.join(dir, 'quality-baseline.json');
    const initial: QualityBaseline = {
      version: '1.0',
      generatedAt: '2026-12-08T00:00:00.000Z',
      totalViolations: 1,
      violations: [
        {
          signature: 'sig-1',
          file: 'src/a.ts',
          functionName: 'fn',
          line: 1,
          metric: 'cyclomatic',
          value: 11,
          threshold: 10,
          message: 'complexity',
        },
      ],
      mutation: {
        engines: {
          gremlins: {
            score: 70,
            killed: 7,
            survived: 3,
            timeout: 0,
            noCoverage: 0,
            totalMutants: 10,
            updatedAt: '2026-12-09T00:00:00.000Z',
          },
        },
      },
    };
    fs.writeFileSync(baselinePath, JSON.stringify(initial, null, 2), 'utf-8');

    writePerEngineMutationBaseline(baselinePath, { pitest: makeSummary(80, 8, 2) }, dir);

    const updated = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as QualityBaseline;
    expect(updated.violations).toHaveLength(1);
    expect(updated.mutation?.score).toBeUndefined();
    expect(updated.mutation?.engines?.gremlins?.score).toBe(70);
    expect(updated.mutation?.engines?.pitest?.score).toBe(80);
  });

  it('evaluates all detected stacks independently, blocks on single-engine regression without writing baseline, and updates atomically when all pass', () => {
    const dir = makePolyglotWorkspace();
    const baselinePath = path.join(dir, 'quality-baseline.json');
    fs.writeFileSync(path.join(dir, 'package.json'), '{}', 'utf-8');
    fs.writeFileSync(path.join(dir, 'stryker.config.mjs'), 'export default {};', 'utf-8');
    fs.writeFileSync(path.join(dir, 'pyproject.toml'), '[project]\nname="app"\n', 'utf-8');

    fs.mkdirSync(path.join(dir, 'reports/mutation'), { recursive: true });
    fs.writeFileSync(
      path.join(dir, 'reports/mutation/mutation.json'),
      JSON.stringify({
        schemaVersion: '1',
        files: { 'src/a.ts': { mutants: [{ status: 'Killed' }, { status: 'Killed' }, { status: 'Killed' }, { status: 'Killed' }, { status: 'Survived' }] } },
      }),
      'utf-8'
    );
    // mutmut scores 60% (3/5) — below its 75% baseline!
    fs.writeFileSync(
      path.join(dir, 'reports/mutation/mutmut.json'),
      JSON.stringify({ killed: 3, survived: 2 }),
      'utf-8'
    );

    const baselinePayload: QualityBaseline = {
      version: '1.0',
      generatedAt: '2026-12-08T00:00:00.000Z',
      totalViolations: 0,
      violations: [],
      mutation: {
        score: 70,
        killed: 7,
        survived: 3,
        timeout: 0,
        noCoverage: 0,
        totalMutants: 10,
        updatedAt: '2026-12-08T00:00:00.000Z',
        engines: {
          'stryker-js': { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
          mutmut: { score: 75, killed: 3, survived: 1, timeout: 0, noCoverage: 0, totalMutants: 4, updatedAt: '2026-12-08T00:00:00.000Z' },
        },
      },
    };
    const rawBaselineBefore = JSON.stringify(baselinePayload, null, 2);
    fs.writeFileSync(baselinePath, rawBaselineBefore, 'utf-8');

    const blocked = verifyMutationGate({
      rootDir: dir,
      baselinePath,
      ratchet: true,
      updateBaseline: true,
    });
    expect(blocked.success).toBe(false);
    expect(blocked.state).toBe('GATE-BLOCKED');
    expect(blocked.engines?.map((e) => e.engine)).toEqual(['stryker-js', 'mutmut']);
    expect(blocked.diagnostics.some((d) => d.engine === 'mutmut')).toBe(true);
    // Single atomic post-loop write must NOT have fired!
    expect(fs.readFileSync(baselinePath, 'utf-8')).toBe(rawBaselineBefore);

    // Fix mutmut to 80% (4/5) and re-run -> both pass and both update atomically
    fs.writeFileSync(
      path.join(dir, 'reports/mutation/mutmut.json'),
      JSON.stringify({ killed: 4, survived: 1 }),
      'utf-8'
    );
    const passed = verifyMutationGate({
      rootDir: dir,
      baselinePath,
      ratchet: true,
      updateBaseline: true,
    });
    expect(passed.success).toBe(true);
    expect(passed.state).toBe('GATE-PASSED');
    expect(passed.baselineUpdated).toBe(true);
    const persisted = JSON.parse(fs.readFileSync(baselinePath, 'utf-8')) as QualityBaseline;
    expect(persisted.mutation?.engines?.['stryker-js']?.score).toBe(80);
    expect(persisted.mutation?.engines?.mutmut?.score).toBe(80);
    expect(persisted.mutation?.score).toBe(80);
  });

  it('fails closed when zero stacks are detected and no --engine/--report is given', () => {
    const dir = makePolyglotWorkspace();
    const res = verifyMutationGate({ rootDir: dir });
    expect(res.success).toBe(false);
    expect(res.state).toBe('GATE-BLOCKED');
    expect(res.diagnostics[0]?.message).toMatch(/--engine/);
  });

  it('appends actionable --engine hint when --report without --engine fails Stryker parsing', () => {
    const dir = makePolyglotWorkspace();
    const xmlReport = path.join(dir, 'mutations.xml');
    fs.writeFileSync(xmlReport, '<mutations><mutation status="KILLED"/></mutations>', 'utf-8');

    const res = verifyMutationGate({ rootDir: dir, reportPath: xmlReport });
    expect(res.success).toBe(false);
    expect(res.state).toBe('GATE-BLOCKED');
    expect(res.diagnostics.some((d) => d.message.includes('--engine'))).toBe(true);
  });
});
