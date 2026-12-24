import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BddStepRegistry } from '@aisdlc/core';
import * as qualityGate from '../../packages/core/src/verifiers/quality-gate.js';
import type { AnalysisResult } from '../../packages/core/src/types/index.js';

type CoveredLinesMap = Map<string, Set<number>>;
type ExtendedResult = AnalysisResult & { endLine?: number; visibility?: 'public' | 'non-public' };

const gateApi = qualityGate as unknown as {
  isFunctionCoveredByLines: (r: ExtendedResult, coveredLines: CoveredLinesMap | null) => boolean;
  auditUnitTestsPerFunction: (
    results: ExtendedResult[],
    rootDir: string,
    testPatterns?: readonly string[],
    indirectCoverageScope?: 'non-public' | 'all' | 'none',
    excludePatterns?: readonly string[]
  ) => Array<{ file: string; functionName: string }>;
};

export function registerSteps(registry: BddStepRegistry): void {
  let tempDir = '';
  let coveredLines: CoveredLinesMap = new Map();
  let publicFn: ExtendedResult;
  let overflowFn: ExtendedResult;
  let untestedNonPublic: Array<{ file: string; functionName: string }> = [];
  let untestedNone: Array<{ file: string; functionName: string }> = [];

  const ensureTempDir = (): string => {
    if (!tempDir) tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb096-fail-'));
    return tempDir;
  };

  registry.given('a repository with analyzed functions lacking direct unit-test name references', () => {
    const dir = ensureTempDir();
    const covPath = path.join(dir, 'coverage.cobertura.xml');
    fs.writeFileSync(
      covPath,
      '<coverage><packages><package><classes><class name="Svc" filename="src/Svc.cs"><lines>' +
        '<line number="11" hits="2"/><line number="25" hits="1"/>' +
        '</lines></class></classes></package></packages></coverage>',
      'utf-8'
    );
    coveredLines = new Map([['src/svc.cs', new Set([11, 25])]]);
  });

  registry.given(
    'one of three violation conditions — a public/exported function covered only indirectly under indirect_coverage_scope non-public, any function covered only indirectly under indirect_coverage_scope none, or a non-public function whose only covered lines fall outside its exact [startLine, endLine] range in an adjacent function (e.g. endLine + 1 to endLine + 4)',
    () => {
      publicFn = {
        functionName: 'PublicIndirect',
        filePath: 'src/Svc.cs',
        relPath: 'src/Svc.cs',
        line: 10,
        endLine: 13,
        loc: 4,
        cyclomatic: 1,
        cognitive: 0,
        maintainability: 90,
        visibility: 'public',
        status: 'PASS',
        violations: [],
      };
      overflowFn = {
        functionName: 'AdjacentOverflow',
        filePath: 'src/Svc.cs',
        relPath: 'src/Svc.cs',
        line: 20,
        endLine: 23,
        loc: 4,
        cyclomatic: 1,
        cognitive: 0,
        maintainability: 90,
        visibility: 'non-public',
        status: 'PASS',
        violations: [],
      };
    }
  );

  registry.when('Gate 1 (aisdlc verify quality) evaluates indirect line coverage and visibility enforcement', () => {
    untestedNonPublic = gateApi.auditUnitTestsPerFunction([publicFn, overflowFn], ensureTempDir(), undefined, 'non-public');
    const noneCopy: ExtendedResult = { ...publicFn, visibility: 'non-public', violations: [], status: 'PASS' };
    untestedNone = gateApi.auditUnitTestsPerFunction([noneCopy], ensureTempDir(), undefined, 'none');
  });

  registry.then('isFunctionCoveredByLines returns false when no covered line falls strictly within [startLine, endLine]', () => {
    assert.equal(gateApi.isFunctionCoveredByLines(overflowFn, coveredLines), false);
  });

  registry.then(
    'Gate 1 rejects the uncovered or scope-ineligible function, transitions to COVERAGE-EVAL-FAILED, and reports a deterministic diagnostic identifying the function and missing direct unit-test coverage',
    () => {
      assert.deepEqual(
        untestedNonPublic.map((u) => u.functionName).sort(),
        ['AdjacentOverflow', 'PublicIndirect']
      );
      assert.equal(untestedNone.length, 1);
      assert.equal(publicFn.status, 'FAIL');
      assert.match(publicFn.violations[0] ?? '', /Missing unit test for function 'PublicIndirect'/);
      fs.rmSync(tempDir, { recursive: true, force: true });
      tempDir = '';
    }
  );
}
