import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BddStepRegistry } from '@aisdlc/core';
import * as coverageNormalizer from '../../packages/core/src/verifiers/coverage-normalizer.js';
import * as qualityGate from '../../packages/core/src/verifiers/quality-gate.js';
import type { AnalysisResult } from '../../packages/core/src/types/index.js';

type CoveredLinesMap = Map<string, Set<number>>;
type ExtendedResult = AnalysisResult & { endLine?: number; visibility?: 'public' | 'non-public' };

const covApi = coverageNormalizer as unknown as {
  readCoveredLinesByFile: (rootDir: string, excludePatterns?: readonly string[]) => CoveredLinesMap | null;
};

const gateApi = qualityGate as unknown as {
  parseQualityPolicy: (content: string) => Record<string, unknown>;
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
  let coveredLines: CoveredLinesMap | null = null;
  let functions: ExtendedResult[] = [];
  let scope: 'non-public' | 'all' = 'non-public';

  const ensureTempDir = (): string => {
    if (!tempDir) tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb096-nom-'));
    return tempDir;
  };

  const writeFile = (relPath: string, content: string): void => {
    const full = path.join(ensureTempDir(), relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    'a polyglot repository containing JaCoCo XML, Go coverprofile, or multiple .NET TestResults Cobertura XML coverage reports alongside analyzed source files',
    () => {
      writeFile(
        'jacoco.xml',
        '<report><package name="com/app"><sourcefile name="Calc.java"><line nr="10" ci="2"/><line nr="11" ci="0"/></sourcefile></package></report>'
      );
      writeFile('coverage.out', 'mode: set\npkg/math.go:5.1,7.3 2 1\n');
      writeFile(
        'services/A/TestResults/g1/coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="A" filename="src/Svc.cs"><lines><line number="20" hits="1"/></lines></class></classes></package></packages></coverage>'
      );
      writeFile(
        'node_modules/ignored/TestResults/g2/coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="X" filename="src/Ignored.cs"><lines><line number="99" hits="1"/></lines></class></classes></package></packages></coverage>'
      );
      writeFile('tests/SvcTests.cs', 'public class SvcTests { public void TestPublicApi() { PublicApi(); } }');
    }
  );

  registry.given(
    'FunctionMetrics with exact [startLine, endLine] boundaries and normalized public or non-public visibility',
    () => {
      functions = [
        {
          functionName: 'InternalHelper',
          filePath: 'src/Svc.cs',
          relPath: 'src/Svc.cs',
          line: 19,
          endLine: 22,
          loc: 4,
          cyclomatic: 1,
          cognitive: 0,
          maintainability: 90,
          visibility: 'non-public',
          status: 'PASS',
          violations: [],
        },
        {
          functionName: 'PublicApi',
          filePath: 'src/Svc.cs',
          relPath: 'src/Svc.cs',
          line: 25,
          endLine: 28,
          loc: 4,
          cyclomatic: 1,
          cognitive: 0,
          maintainability: 90,
          visibility: 'public',
          status: 'PASS',
          violations: [],
        },
      ];
    }
  );

  registry.given(
    'quality-policy.yaml configuring thresholds.test_enforcement.indirect_coverage_scope as non-public (default) or all',
    () => {
      const policy = gateApi.parseQualityPolicy('thresholds:\n  max_cyclomatic: 10\n');
      assert.equal(policy.indirect_coverage_scope, 'non-public');
      scope = 'non-public';
    }
  );

  registry.when(
    'Gate 1 (aisdlc verify quality) runs readCoveredLinesByFile to merge all discovered coverage reports and evaluates isFunctionCoveredByLines for functions without direct test name references',
    () => {
      coveredLines = covApi.readCoveredLinesByFile(ensureTempDir(), ['node_modules']);
    }
  );

  registry.then(
    'readCoveredLinesByFile parses JaCoCo XML (ci > 0), expands Go coverprofile line intervals (count > 0), and recursively merges all multi-project Cobertura XML reports into a unified per-file covered-line map while respecting excluded directories',
    () => {
      assert.ok(coveredLines, 'Expected merged covered lines map');
      assert.equal(coveredLines.get('com/app/calc.java')?.has(10), true);
      assert.equal(coveredLines.get('com/app/calc.java')?.has(11) ?? false, false);
      assert.equal(coveredLines.get('pkg/math.go')?.has(5), true);
      assert.equal(coveredLines.get('pkg/math.go')?.has(7), true);
      assert.equal(coveredLines.get('src/svc.cs')?.has(20), true);
      assert.equal(coveredLines.has('src/ignored.cs'), false);
    }
  );

  registry.then(
    'under indirect_coverage_scope non-public, non-public functions with at least one covered line inside [startLine, endLine] satisfy Gate 1 while public functions with direct unit-test references pass',
    () => {
      const untested = gateApi.auditUnitTestsPerFunction(functions, ensureTempDir(), undefined, scope, ['node_modules']);
      assert.equal(untested.length, 0);
    }
  );

  registry.then(
    'under indirect_coverage_scope all, both public and non-public functions with covered lines inside [startLine, endLine] satisfy Gate 1 and transition to COVERAGE-EVAL-PASSED',
    () => {
      const indirectPair: ExtendedResult[] = [
        { ...functions[0], violations: [], status: 'PASS' },
        { ...functions[1], functionName: 'IndirectPublic', line: 19, endLine: 22, violations: [], status: 'PASS' },
      ];
      const untestedAll = gateApi.auditUnitTestsPerFunction(indirectPair, ensureTempDir(), undefined, 'all', ['node_modules']);
      assert.equal(untestedAll.length, 0);
      assert.equal(gateApi.isFunctionCoveredByLines(indirectPair[0], coveredLines), true);
      fs.rmSync(tempDir, { recursive: true, force: true });
      tempDir = '';
    }
  );
}
