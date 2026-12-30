// Architecture Verification: CMP-096-POLYGLOT-INDIRECT-COVERAGE
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as coverageNormalizer from '../src/verifiers/coverage-normalizer.js';
import * as polyglotScanner from '../src/verifiers/ast/polyglot-scanner.js';
import { extractFunctionsTypeScriptAst } from '../src/verifiers/ast/typescript-ast.js';
import { extractFunctionsPythonAst } from '../src/verifiers/ast/python-ast.js';
import * as qualityGate from '../src/verifiers/quality-gate.js';
import type { AnalysisResult, FunctionMetrics } from '../src/types/index.js';

type CoveredLinesMap = Map<string, Set<number>>;
type FunctionVisibility = 'public' | 'non-public';
type IndirectCoverageScope = 'non-public' | 'all' | 'none';

interface ExtendedFunctionMetrics extends FunctionMetrics {
  endLine?: number;
  visibility?: FunctionVisibility;
}

interface ExtendedAnalysisResult extends AnalysisResult {
  endLine?: number;
  visibility?: FunctionVisibility;
}

const covApi = coverageNormalizer as unknown as {
  MAX_GO_COVER_SPAN?: number;
  MAX_WALK_DEPTH?: number;
  mergeCoveredLines?: (target: CoveredLinesMap, source: CoveredLinesMap) => void;
  parseJacocoCoveredLines?: (xml: string) => CoveredLinesMap;
  parseGoCoverLineRange?: (
    raw: string
  ) => { file: string; startLine: number; endLine: number; count: number } | null;
  parseGoCoverProfileLines?: (raw: string) => CoveredLinesMap;
  findDotNetTestResultsCobertura?: (rootDir: string, excludePatterns?: readonly string[]) => string[];
  readCoveredLinesByFile: (rootDir: string, excludePatterns?: readonly string[]) => CoveredLinesMap | null;
};

const polyApi = polyglotScanner as unknown as {
  classifyPolyglotVisibility?: (header: string, name: string, ext: string) => FunctionVisibility;
  extractFunctionsPolyglot: (content: string, filePath: string) => ExtendedFunctionMetrics[];
};

const gateApi = qualityGate as unknown as {
  parseQualityPolicy: (content: string) => Record<string, unknown>;
  isFunctionCoveredByLines: (r: ExtendedAnalysisResult, coveredLines: CoveredLinesMap | null) => boolean;
  auditUnitTestsPerFunction: (
    results: ExtendedAnalysisResult[],
    rootDir: string,
    testPatterns?: readonly string[],
    indirectCoverageScope?: IndirectCoverageScope,
    excludePatterns?: readonly string[]
  ) => Array<{ file: string; functionName: string }>;
};

describe('CHG-096: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1', () => {
  let tempDir: string;
  let outsideDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg096-'));
    outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg096-ext-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  });

  function writeFile(baseDir: string, relPath: string, content: string): string {
    const full = path.join(baseDir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
    return full;
  }

  function makeResult(overrides: Partial<ExtendedAnalysisResult>): ExtendedAnalysisResult {
    return {
      functionName: overrides.functionName ?? 'helper',
      filePath: overrides.filePath ?? 'src/Service.cs',
      relPath: overrides.relPath ?? 'src/Service.cs',
      line: overrides.line ?? 10,
      endLine: overrides.endLine,
      loc: overrides.loc ?? 4,
      cyclomatic: overrides.cyclomatic ?? 1,
      cognitive: overrides.cognitive ?? 0,
      maintainability: overrides.maintainability ?? 90,
      visibility: overrides.visibility,
      status: overrides.status ?? 'PASS',
      violations: overrides.violations ? [...overrides.violations] : [],
    };
  }

  describe('JaCoCo XML line-level parsing', () => {
    it('parses covered lines (ci > 0) with single and double quotes, ignores self-closing sourcefile and <packages> wrapper', () => {
      expect(typeof covApi.parseJacocoCoveredLines).toBe('function');
      const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<report name="demo">',
        '  <packages>',
        '    <package name="com/example">',
        '      <sourcefile name="Empty.java"/>',
        '      <sourcefile name="Calc.java">',
        '        <line nr="10" mi="0" ci="3" mb="0" cb="0"/>',
        '        <line nr="11" mi="2" ci="0" mb="0" cb="0"/>',
        "        <line nr='12' mi='0' ci='1' mb='0' cb='0'/>",
        '      </sourcefile>',
        '    </package>',
        '  </packages>',
        '</report>',
      ].join('\n');

      const map = covApi.parseJacocoCoveredLines!(xml);
      expect(Array.from(map.get('com/example/calc.java') ?? []).sort((a, b) => a - b)).toEqual([10, 12]);
      expect(map.has('com/example/empty.java')).toBe(false);
    });

    it('merges JaCoCo XML from jacoco.xml candidate in readCoveredLinesByFile', () => {
      writeFile(
        tempDir,
        'jacoco.xml',
        '<report><package name="pkg/app"><sourcefile name="Runner.java">' +
          '<line nr="5" ci="2"/><line nr="6" ci="0"/>' +
          '</sourcefile></package></report>'
      );

      const merged = covApi.readCoveredLinesByFile(tempDir);
      expect(Array.from(merged?.get('pkg/app/runner.java') ?? [])).toEqual([5]);
    });
  });

  describe('Go coverprofile line-level parsing & DoS guard', () => {
    it('expands [startLine..endLine] for count > 0 on Unix and Windows paths using last-colon split', () => {
      expect(typeof covApi.parseGoCoverLineRange).toBe('function');
      expect(typeof covApi.parseGoCoverProfileLines).toBe('function');

      const winRange = covApi.parseGoCoverLineRange!('C:\\repo\\pkg\\svc.go:10.2,12.5 3 2');
      expect(winRange).toEqual({
        file: 'C:\\repo\\pkg\\svc.go',
        startLine: 10,
        endLine: 12,
        count: 2,
      });

      const profile = [
        'mode: atomic',
        'pkg/svc.go:4.1,6.5 3 1',
        'pkg/svc.go:8.1,9.5 2 0',
        'C:\\repo\\pkg\\win.go:2.1,3.4 2 5',
      ].join('\n');
      const map = covApi.parseGoCoverProfileLines!(profile);
      expect(Array.from(map.get('pkg/svc.go') ?? []).sort((a, b) => a - b)).toEqual([4, 5, 6]);
      expect(Array.from(map.get('c:/repo/pkg/win.go') ?? []).sort((a, b) => a - b)).toEqual([2, 3]);
    });

    it('rejects startLine < 1, non-integer values, and crafted DoS span exceeding MAX_GO_COVER_SPAN', () => {
      expect(typeof covApi.parseGoCoverLineRange).toBe('function');
      expect(covApi.parseGoCoverLineRange!('pkg/a.go:0.1,2.1 1 1')).toBeNull();
      expect(covApi.parseGoCoverLineRange!('pkg/a.go:abc.1,2.1 1 1')).toBeNull();
      expect(covApi.parseGoCoverLineRange!('pkg/a.go:1.1,999999999.1 1 1')).toBeNull();
      expect(covApi.parseGoCoverLineRange!('pkg/a.go:5.1,3.1 1 1')).toBeNull();
    });
  });

  describe('Multi-project .NET Cobertura discovery, merging & workspace confinement', () => {
    it('recursively discovers **/TestResults/**/coverage.cobertura.xml and merges across reports including LCOV', () => {
      expect(typeof covApi.findDotNetTestResultsCobertura).toBe('function');

      writeFile(
        tempDir,
        'services/A/TestResults/guid-1/coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="A" filename="src/A.cs">' +
          '<lines><line number="10" hits="2"/></lines></class></classes></package></packages></coverage>'
      );
      writeFile(
        tempDir,
        'services/B/TestResults/guid-2/coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="B" filename="src/B.cs">' +
          '<lines><line number="22" hits="1"/></lines></class></classes></package></packages></coverage>'
      );
      writeFile(
        tempDir,
        'node_modules/ignored/TestResults/guid-3/coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="X" filename="src/X.cs">' +
          '<lines><line number="99" hits="1"/></lines></class></classes></package></packages></coverage>'
      );
      writeFile(tempDir, 'coverage/lcov.info', 'SF:src/helper.ts\nDA:7,3\nend_of_record\n');
      writeFile(
        tempDir,
        'coverage.out',
        'mode: set\npkg/math.go:15.1,16.4 2 1\n'
      );

      const discovered = covApi.findDotNetTestResultsCobertura!(tempDir, ['node_modules']);
      expect(discovered).toEqual([
        'services/A/TestResults/guid-1/coverage.cobertura.xml',
        'services/B/TestResults/guid-2/coverage.cobertura.xml',
      ]);

      const merged = covApi.readCoveredLinesByFile(tempDir, ['node_modules']);
      expect(merged?.get('src/a.cs')?.has(10)).toBe(true);
      expect(merged?.get('src/b.cs')?.has(22)).toBe(true);
      expect(merged?.get('src/helper.ts')?.has(7)).toBe(true);
      expect(merged?.get('pkg/math.go')?.has(15)).toBe(true);
      expect(merged?.has('src/x.cs')).toBe(false);
    });

    it('returns [] for missing rootDir, regular-file TestResults, and ignores depths > MAX_WALK_DEPTH', () => {
      expect(typeof covApi.findDotNetTestResultsCobertura).toBe('function');

      expect(covApi.findDotNetTestResultsCobertura!(path.join(tempDir, 'does-not-exist'))).toEqual([]);

      writeFile(tempDir, 'TestResults', 'not a directory');
      expect(covApi.findDotNetTestResultsCobertura!(tempDir)).toEqual([]);

      const deepSegments = Array.from({ length: 22 }, (_, i) => `d${i}`).join('/');
      writeFile(
        tempDir,
        `${deepSegments}/TestResults/g/coverage.cobertura.xml`,
        '<coverage line-rate="1"></coverage>'
      );
      expect(covApi.findDotNetTestResultsCobertura!(tempDir)).toEqual([]);
    });

    it('rejects symlinked coverage candidates pointing outside rootDir', () => {
      expect(typeof covApi.findDotNetTestResultsCobertura).toBe('function');

      const extCov = writeFile(
        outsideDir,
        'coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="Leak" filename="src/Leak.cs">' +
          '<lines><line number="1" hits="99"/></lines></class></classes></package></packages></coverage>'
      );
      const trDir = path.join(tempDir, 'proj', 'TestResults', 'linked');
      fs.mkdirSync(trDir, { recursive: true });
      const linkPath = path.join(trDir, 'coverage.cobertura.xml');
      let symlinkCreated = false;
      try {
        fs.symlinkSync(extCov, linkPath, 'file');
        symlinkCreated = true;
      } catch {
        // Fallback: directory junction symlink on Windows without developer mode
        try {
          const extDir = path.join(outsideDir, 'ext-tr');
          writeFile(
            outsideDir,
            'ext-tr/coverage.cobertura.xml',
            '<coverage><packages><package><classes><class name="Leak" filename="src/Leak.cs">' +
              '<lines><line number="1" hits="99"/></lines></class></classes></package></packages></coverage>'
          );
          fs.symlinkSync(extDir, path.join(tempDir, 'proj', 'TestResults', 'ext-link'), 'junction');
          symlinkCreated = true;
        } catch {
          symlinkCreated = false;
        }
      }
      if (!symlinkCreated) {
        return;
      }

      const found = covApi.findDotNetTestResultsCobertura!(tempDir);
      expect(found).toEqual([]);
      const merged = covApi.readCoveredLinesByFile(tempDir);
      expect(merged?.has('src/leak.cs') ?? false).toBe(false);
    });
  });

  describe('Exact [startLine, endLine] boundaries (no +4 overflow)', () => {
    it('does not treat a covered line in the adjacent next method as covering the preceding method', () => {
      const coveredLines: CoveredLinesMap = new Map([['src/service.cs', new Set([15])]]);
      const preceding = makeResult({
        functionName: 'UncoveredHelper',
        relPath: 'src/Service.cs',
        line: 10,
        endLine: 13,
        loc: 4,
        visibility: 'non-public',
      });
      const adjacent = makeResult({
        functionName: 'CoveredNext',
        relPath: 'src/Service.cs',
        line: 14,
        endLine: 18,
        loc: 5,
        visibility: 'non-public',
      });

      expect(gateApi.isFunctionCoveredByLines(preceding, coveredLines)).toBe(false);
      expect(gateApi.isFunctionCoveredByLines(adjacent, coveredLines)).toBe(true);
    });

    it('matches exact inclusive startLine and endLine endpoints', () => {
      const startOnly: CoveredLinesMap = new Map([['src/a.cs', new Set([10])]]);
      const endOnly: CoveredLinesMap = new Map([['src/a.cs', new Set([13])]]);
      const afterEnd: CoveredLinesMap = new Map([['src/a.cs', new Set([14])]]);
      const fn = makeResult({ relPath: 'src/a.cs', line: 10, endLine: 13, loc: 4, visibility: 'non-public' });

      expect(gateApi.isFunctionCoveredByLines(fn, startOnly)).toBe(true);
      expect(gateApi.isFunctionCoveredByLines(fn, endOnly)).toBe(true);
      expect(gateApi.isFunctionCoveredByLines(fn, afterEnd)).toBe(false);
    });
  });

  describe('Polyglot visibility classification & exact endLine extraction', () => {
    it('classifies C#/Java/Kotlin visibility ignoring attributes, comments, and parameter names/types', () => {
      expect(typeof polyApi.classifyPolyglotVisibility).toBe('function');
      const classify = polyApi.classifyPolyglotVisibility!;

      expect(classify('private void Helper()', 'Helper', '.cs')).toBe('non-public');
      expect(classify('protected int Calc()', 'Calc', '.cs')).toBe('non-public');
      expect(classify('internal string Format()', 'Format', '.cs')).toBe('non-public');
      expect(classify('void packageLocal()', 'packageLocal', '.java')).toBe('non-public');
      expect(classify('[Obsolete("internal")] public void Execute(InternalDto internal)', 'Execute', '.cs')).toBe('public');
      expect(classify('/* private */ public void Run()', 'Run', '.java')).toBe('public');
      expect(classify('fun run()', 'run', '.kt')).toBe('public');
      expect(classify('private fun helper()', 'helper', '.kt')).toBe('non-public');

      const csAllman = [
        'public class Svc',
        '{',
        '  [Obsolete("internal")]',
        '  public int Compute(int x)',
        '  {',
        '    return Helper(x);',
        '  }',
        '  private int Helper(int x)',
        '  {',
        '    return x + 1;',
        '  }',
        '}',
      ].join('\n');
      const csFns = polyApi.extractFunctionsPolyglot(csAllman, 'src/Svc.cs');
      const computeFn = csFns.find((f) => f.functionName === 'Compute');
      const helperFn = csFns.find((f) => f.functionName === 'Helper');
      expect(computeFn?.visibility).toBe('public');
      expect(helperFn?.visibility).toBe('non-public');
      expect(computeFn?.endLine).toBe(7);
      expect(helperFn?.endLine).toBe(11);
    });

    it('classifies TypeScript/JavaScript exports, re-exports, default exports, and class members', () => {
      const tsCode = [
        'export function directExport() {',
        '  return 1;',
        '}',
        'function reExported() {',
        '  return 2;',
        '}',
        'function aliasedExport() {',
        '  return 3;',
        '}',
        'function defaultExported() {',
        '  return 4;',
        '}',
        'function localHelper() {',
        '  return 5;',
        '}',
        'export class Service {',
        '  public run() {',
        '    return localHelper();',
        '  }',
        '  public arrowProp = () => 6;',
        '  private secret() {',
        '    return 7;',
        '  }',
        '  protected guard() {',
        '    return 8;',
        '  }',
        '}',
        'export { reExported, aliasedExport as publicAlias };',
        'export default defaultExported;',
      ].join('\n');

      const fns = extractFunctionsTypeScriptAst(tsCode, 'src/sample.ts') as ExtendedFunctionMetrics[];
      const byName = new Map(fns.map((f) => [f.functionName, f]));

      expect(byName.get('directExport')?.visibility).toBe('public');
      expect(byName.get('directExport')?.endLine).toBe(3);
      expect(byName.get('reExported')?.visibility).toBe('public');
      expect(byName.get('aliasedExport')?.visibility).toBe('public');
      expect(byName.get('defaultExported')?.visibility).toBe('public');
      expect(byName.get('localHelper')?.visibility).toBe('non-public');
      expect(byName.get('run')?.visibility).toBe('public');
      expect(byName.get('arrowProp')?.visibility).toBe('public');
      expect(byName.get('secret')?.visibility).toBe('non-public');
      expect(byName.get('guard')?.visibility).toBe('non-public');
    });

    it('classifies Python _helper vs run and includes body in endLine for multiline signatures', () => {
      const pyCode = [
        'def _helper(',
        '    value: int,',
        '    offset: int = 1,',
        ') -> int:',
        '    total = value + offset',
        '    return total',
        '',
        'def run(x: int) -> int:',
        '    return _helper(x)',
      ].join('\n');

      const astReport = extractFunctionsPythonAst(pyCode, 'src/app.py');
      const astFns = astReport.functions as ExtendedFunctionMetrics[];
      const helper = astFns.find((f) => f.functionName === '_helper');
      const run = astFns.find((f) => f.functionName === 'run');
      expect(helper?.visibility).toBe('non-public');
      expect(helper?.endLine).toBe(6);
      expect(run?.visibility).toBe('public');
      expect(run?.endLine).toBe(9);

      const polyFns = polyApi.extractFunctionsPolyglot(pyCode, 'src/app.py');
      const polyHelper = polyFns.find((f) => f.functionName === '_helper');
      expect(polyHelper?.visibility).toBe('non-public');
      expect(polyHelper?.endLine).toBe(6);
    });

    it('classifies Go exported vs unexported and Rust pub fn / pub extern "C" fn vs fn', () => {
      expect(typeof polyApi.classifyPolyglotVisibility).toBe('function');
      const classify = polyApi.classifyPolyglotVisibility!;

      expect(classify('func helper()', 'helper', '.go')).toBe('non-public');
      expect(classify('func HandleRequest()', 'HandleRequest', '.go')).toBe('public');
      expect(classify('pub fn process()', 'process', '.rs')).toBe('public');
      expect(classify('pub extern "C" fn ffi_entry()', 'ffi_entry', '.rs')).toBe('public');
      expect(classify('pub(crate) fn internal_op()', 'internal_op', '.rs')).toBe('non-public');
      expect(classify('fn private_op()', 'private_op', '.rs')).toBe('non-public');
    });
  });

  describe('Policy parsing & fail-closed validation', () => {
    it('defaults indirect_coverage_scope to non-public, accepts all/none, and rejects invalid values', () => {
      const defaultPolicy = gateApi.parseQualityPolicy('thresholds:\n  max_cyclomatic: 10\n');
      expect(defaultPolicy.indirect_coverage_scope).toBe('non-public');

      const allPolicy = gateApi.parseQualityPolicy(
        'thresholds:\n  test_enforcement:\n    indirect_coverage_scope: all\n'
      );
      expect(allPolicy.indirect_coverage_scope).toBe('all');

      const nonePolicy = gateApi.parseQualityPolicy(
        'thresholds:\n  test_enforcement:\n    indirect_coverage_scope: none\n'
      );
      expect(nonePolicy.indirect_coverage_scope).toBe('none');

      expect(() =>
        gateApi.parseQualityPolicy('thresholds:\n  test_enforcement:\n    indirect_coverage_scope: invalid_mode\n')
      ).toThrow(/Fail-Closed|indirect_coverage_scope/i);
    });
  });

  describe('Visibility-aware auditUnitTestsPerFunction', () => {
    it('enforces indirect_coverage_scope non-public (default), all, and none', () => {
      writeFile(
        tempDir,
        'coverage.cobertura.xml',
        '<coverage><packages><package><classes><class name="Svc" filename="src/Svc.cs"><lines>' +
          '<line number="11" hits="1"/><line number="21" hits="1"/>' +
          '</lines></class></classes></package></packages></coverage>'
      );

      const makePair = (): ExtendedAnalysisResult[] => [
        makeResult({
          functionName: 'InternalHelper',
          relPath: 'src/Svc.cs',
          line: 10,
          endLine: 13,
          loc: 4,
          visibility: 'non-public',
        }),
        makeResult({
          functionName: 'PublicEntry',
          relPath: 'src/Svc.cs',
          line: 20,
          endLine: 23,
          loc: 4,
          visibility: 'public',
        }),
      ];

      // Default ('non-public'): private helper passes, public method fails
      const nonPublicUntested = gateApi.auditUnitTestsPerFunction(makePair(), tempDir);
      expect(nonPublicUntested.map((u) => u.functionName)).toEqual(['PublicEntry']);

      // 'all': both pass
      const allUntested = gateApi.auditUnitTestsPerFunction(makePair(), tempDir, undefined, 'all');
      expect(allUntested).toEqual([]);

      // 'none': both fail
      const noneUntested = gateApi.auditUnitTestsPerFunction(makePair(), tempDir, undefined, 'none');
      expect(noneUntested.map((u) => u.functionName).sort()).toEqual(['InternalHelper', 'PublicEntry']);
    });
  });
});
