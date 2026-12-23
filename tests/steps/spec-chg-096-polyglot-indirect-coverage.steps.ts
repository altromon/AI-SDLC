import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BddStepRegistry } from '@aisdlc/core';
import * as coverageNormalizer from '../../packages/core/src/verifiers/coverage-normalizer.js';
import * as qualityGate from '../../packages/core/src/verifiers/quality-gate.js';
import type { AnalysisResult } from '../../packages/core/src/types/index.js';

type CoveredLinesMap = Map<string, Set<number>>;
type Scope = 'non-public' | 'all' | 'none';
type ExtendedResult = AnalysisResult & { endLine?: number; visibility?: 'public' | 'non-public' };

const covApi = coverageNormalizer as unknown as {
  findDotNetTestResultsCobertura?: (rootDir: string, excludePatterns?: readonly string[]) => string[];
  readCoveredLinesByFile: (rootDir: string, excludePatterns?: readonly string[]) => CoveredLinesMap | null;
};

const gateApi = qualityGate as unknown as {
  parseQualityPolicy: (content: string) => Record<string, unknown>;
  auditUnitTestsPerFunction: (
    results: ExtendedResult[],
    rootDir: string,
    testPatterns?: readonly string[],
    indirectCoverageScope?: Scope,
    excludePatterns?: readonly string[]
  ) => Array<{ file: string; functionName: string }>;
};

export function registerSteps(registry: BddStepRegistry): void {
  let tempDir = '';
  let outsideDir = '';
  let merged: CoveredLinesMap | null = null;
  let currentScope: Scope = 'non-public';
  let currentVisibility: 'public' | 'non-public' = 'non-public';
  let currentCoveredOffset = 'startLine';
  let evalResult = '';
  let invalidCase = '';
  let discoveredPaths: string[] = [];

  const resetDirs = (): string => {
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
    if (outsideDir) fs.rmSync(outsideDir, { recursive: true, force: true });
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-spec096-'));
    outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-spec096-ext-'));
    return tempDir;
  };

  const writeFile = (base: string, rel: string, content: string): string => {
    const full = path.join(base, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
    return full;
  };

  registry.given('a polyglot repository with JaCoCo XML, Go coverprofile, and multiple TestResults Cobertura XML reports', () => {
    const dir = resetDirs();
    writeFile(dir, 'jacoco.xml', '<report><package name="pkg"><sourcefile name="A.java"><line nr="8" ci="1"/></sourcefile></package></report>');
    writeFile(dir, 'coverage.out', 'mode: set\npkg/a.go:4.1,5.2 2 1\n');
    writeFile(
      dir,
      'p1/TestResults/g1/coverage.cobertura.xml',
      '<coverage><packages><package><classes><class name="S" filename="src/S.cs"><lines><line number="11" hits="1"/></lines></class></classes></package></packages></coverage>'
    );
    writeFile(
      dir,
      'node_modules/skip/TestResults/g2/coverage.cobertura.xml',
      '<coverage><packages><package><classes><class name="X" filename="src/X.cs"><lines><line number="1" hits="1"/></lines></class></classes></package></packages></coverage>'
    );
  });

  registry.given('quality-policy.yaml uses the default indirect_coverage_scope of non-public', () => {
    const policy = gateApi.parseQualityPolicy('thresholds:\n  max_cyclomatic: 10\n');
    assert.equal(policy.indirect_coverage_scope, 'non-public');
    currentScope = 'non-public';
  });

  registry.when('Gate 1 runs readCoveredLinesByFile and auditUnitTestsPerFunction', () => {
    merged = covApi.readCoveredLinesByFile(tempDir, ['node_modules']);
  });

  registry.then('covered lines from all reports are merged deterministically while ignoring excluded directories', () => {
    assert.ok(merged);
    assert.equal(merged.get('pkg/a.java')?.has(8), true);
    assert.equal(merged.get('pkg/a.go')?.has(4), true);
    assert.equal(merged.get('src/s.cs')?.has(11), true);
    assert.equal(merged.has('src/x.cs'), false);
  });

  registry.then('non-public functions with covered lines strictly within [startLine, endLine] pass Gate 1', () => {
    const fn: ExtendedResult = {
      functionName: 'Helper',
      filePath: 'src/S.cs',
      relPath: 'src/S.cs',
      line: 10,
      endLine: 13,
      loc: 4,
      cyclomatic: 1,
      cognitive: 0,
      maintainability: 90,
      visibility: 'non-public',
      status: 'PASS',
      violations: [],
    };
    const untested = gateApi.auditUnitTestsPerFunction([fn], tempDir, undefined, currentScope, ['node_modules']);
    assert.equal(untested.length, 0);
  });

  registry.given(
    /^a function with visibility "([^"]+)" and covered line "([^"]+)" relative to \[startLine, endLine\]$/,
    (_ctx: unknown, vis: string, offset: string) => {
      currentVisibility = vis as 'public' | 'non-public';
      currentCoveredOffset = offset;
    }
  );

  registry.given(/^indirect_coverage_scope is configured as "([^"]+)"$/, (_ctx: unknown, scopeVal: string) => {
    currentScope = scopeVal as Scope;
  });

  registry.when('Gate 1 evaluates indirect line coverage without a direct unit-test reference', () => {
    const dir = resetDirs();
    const startLine = 10;
    const endLine = 13;
    const hitLine =
      currentCoveredOffset === 'startLine'
        ? startLine
        : currentCoveredOffset === 'endLine'
          ? endLine
          : endLine + 1;
    writeFile(
      dir,
      'coverage.cobertura.xml',
      `<coverage><packages><package><classes><class name="C" filename="src/C.cs"><lines><line number="${hitLine}" hits="1"/></lines></class></classes></package></packages></coverage>`
    );
    const fn: ExtendedResult = {
      functionName: 'TargetFn',
      filePath: 'src/C.cs',
      relPath: 'src/C.cs',
      line: startLine,
      endLine,
      loc: 4,
      cyclomatic: 1,
      cognitive: 0,
      maintainability: 90,
      visibility: currentVisibility,
      status: 'PASS',
      violations: [],
    };
    const untested = gateApi.auditUnitTestsPerFunction([fn], dir, undefined, currentScope);
    evalResult = untested.length === 0 ? 'pass' : 'fail';
  });

  registry.then(/^the function evaluation result is "([^"]+)"$/, (_ctx: unknown, expected: string) => {
    assert.equal(evalResult, expected);
  });

  registry.given(/^an invalid configuration or uncovered range "([^"]+)"$/, (_ctx: unknown, caseName: string) => {
    invalidCase = caseName;
  });

  registry.when('Gate 1 parses quality-policy.yaml or evaluates indirect coverage', () => {
    const dir = resetDirs();
    if (invalidCase === 'invalid_indirect_coverage_scope_value') {
      try {
        gateApi.parseQualityPolicy('thresholds:\n  test_enforcement:\n    indirect_coverage_scope: bogus\n');
        evalResult = 'NO_ERROR';
      } catch {
        evalResult = 'FAIL_CLOSED_POLICY_ERROR';
      }
      return;
    }
    const lineNum = invalidCase === 'adjacent_function_line_endLine_plus_2' ? 15 : 11;
    const visibility = invalidCase === 'public_method_without_direct_test' ? 'public' : 'non-public';
    writeFile(
      dir,
      'coverage.cobertura.xml',
      `<coverage><packages><package><classes><class name="C" filename="src/C.cs"><lines><line number="${lineNum}" hits="1"/></lines></class></classes></package></packages></coverage>`
    );
    const fn: ExtendedResult = {
      functionName: 'ViolatingFn',
      filePath: 'src/C.cs',
      relPath: 'src/C.cs',
      line: 10,
      endLine: 13,
      loc: 4,
      cyclomatic: 1,
      cognitive: 0,
      maintainability: 90,
      visibility,
      status: 'PASS',
      violations: [],
    };
    const untested = gateApi.auditUnitTestsPerFunction([fn], dir, undefined, 'non-public');
    evalResult = untested.length === 1 ? 'MISSING_UNIT_TEST_VIOLATION' : 'UNEXPECTED_PASS';
  });

  registry.then(/^Gate 1 fails closed with "([^"]+)"$/, (_ctx: unknown, expected: string) => {
    assert.equal(evalResult, expected);
  });

  registry.given('a workspace containing excluded directories and a TestResults symlink pointing outside the workspace root', () => {
    const dir = resetDirs();
    writeFile(
      dir,
      'node_modules/pkg/TestResults/g/coverage.cobertura.xml',
      '<coverage line-rate="1"></coverage>'
    );
    const extFile = writeFile(outsideDir, 'coverage.cobertura.xml', '<coverage line-rate="1"></coverage>');
    const trDir = path.join(dir, 'svc', 'TestResults', 'link');
    fs.mkdirSync(trDir, { recursive: true });
    try {
      fs.symlinkSync(extFile, path.join(trDir, 'coverage.cobertura.xml'), 'file');
    } catch {
      const extSub = path.join(outsideDir, 'sub');
      writeFile(outsideDir, 'sub/coverage.cobertura.xml', '<coverage line-rate="1"></coverage>');
      try {
        fs.symlinkSync(extSub, path.join(dir, 'svc', 'TestResults', 'ext-junction'), 'junction');
      } catch {
        // Environment does not permit symlinks/junctions
      }
    }
  });

  registry.when('findDotNetTestResultsCobertura discovers coverage.cobertura.xml files', () => {
    assert.equal(typeof covApi.findDotNetTestResultsCobertura, 'function');
    discoveredPaths = covApi.findDotNetTestResultsCobertura!(tempDir, ['node_modules']);
  });

  registry.then('excluded directories and out-of-workspace symlinks are ignored without reading external files', () => {
    assert.deepEqual(discoveredPaths, []);
  });
}
