/**
 * Direct unit tests for CHG-096 internal helper functions.
 * Satisfies FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001.
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  collectJacocoLineTags,
  collectJacocoSourcefileLines,
  collectTestResultsEntry,
  findNextTagStart,
  findTagCloseIndex,
  isTagNameBoundary,
  isValidGoRange,
  MAX_TOTAL_GO_COVER_LINES,
  mergeCandidateCoveredLines,
  mergeCoveredLines,
  parseGoCoverLineRange,
  parseGoCoverProfileLines,
  parseJacocoCoveredLines,
  readNextXmlBlock,
  readSortedEntries,
  readXmlStringAttr,
  safeStat,
  scanXmlBlocks,
  stripXmlComments,
  tryCandidates,
  walkTestResultsCobertura,
} from '../src/verifiers/coverage-normalizer.js';
import {
  analyzePolyglotBody,
  classifyJvmOrDotNetVisibility,
  classifyPolyglotVisibility,
  classifyRustVisibility,
  computePolyglotLines,
  computePythonEndLine,
  extractFunctionsPolyglot,
  extractModifierPrefix,
  findPrecedingModifierLine,
  finishBlock,
  skipAnnotation,
  skipBalanced,
  skipQuoted,
  updateParenDepth,
} from '../src/verifiers/ast/polyglot-scanner.js';
import {
  createTempSourceFile,
  extractFunctionsTypeScriptAst,
  getMemberNameText,
  getSharedProject,
  isInExportedObjectLiteral,
  isTsMemberAccessorOrMethod,
  resolveExpressionVisibility,
  isExportedTsVariable,
  resolveMethodOrAccessorVisibility,
  resolveTsFunctionVisibility,
  resolveTsMemberVisibility,
} from '../src/verifiers/ast/typescript-ast.js';
import {
  applyIndirectCoverageScope,
  createDefaultQualityPolicy,
  isFunctionSatisfiedByTests,
  isIndirectCoverageAllowed,
  preSanitizeTestFile,
} from '../src/verifiers/quality-gate.js';
import type { AnalysisResult } from '../src/types/index.js';
import { Node, SyntaxKind } from 'ts-morph';

describe('CHG-096 helper unit tests', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg096-helpers-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('mergeCoveredLines unions line sets across files', () => {
    const target = new Map<string, Set<number>>([['a.ts', new Set([1, 2])]]);
    const source = new Map<string, Set<number>>([
      ['a.ts', new Set([2, 3])],
      ['b.ts', new Set([10])],
    ]);
    mergeCoveredLines(target, source);
    expect(Array.from(target.get('a.ts') ?? []).sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(Array.from(target.get('b.ts') ?? [])).toEqual([10]);
  });

  it('readXmlStringAttr supports double quotes, single quotes, and missing attributes', () => {
    expect(readXmlStringAttr('<package name="com/example">', 'name')).toBe('com/example');
    expect(readXmlStringAttr("<sourcefile name='Calc.java'>", 'name')).toBe('Calc.java');
    expect(readXmlStringAttr('<sourcefile>', 'name')).toBeUndefined();
  });

  it('isTagNameBoundary distinguishes tag boundaries from prefixes', () => {
    expect(isTagNameBoundary(' ')).toBe(true);
    expect(isTagNameBoundary('>')).toBe(true);
    expect(isTagNameBoundary('/')).toBe(true);
    expect(isTagNameBoundary('s')).toBe(false);
  });

  it('findNextTagStart skips prefix-collisions such as <packages>', () => {
    const xml = '<packages><package name="a"/></packages>';
    expect(findNextTagStart(xml, '<package', 0)).toBe(10);
    expect(findNextTagStart(xml, '<missing', 0)).toBe(-1);
  });

  it('scanXmlBlocks extracts matching blocks and skips self-closing tags', () => {
    const xml = '<package name="empty"/><package name="real"><sourcefile name="A.java"/></package>';
    const blocks = scanXmlBlocks(xml, 'package');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].openTag).toBe('<package name="real">');
  });

  it('collectJacocoLineTags and collectJacocoSourcefileLines record ci > 0 lines', () => {
    const map = new Map<string, Set<number>>();
    collectJacocoLineTags('<line nr="4" ci="2"/><line nr="5" ci="0"/>', 'pkg/a.java', map);
    expect(Array.from(map.get('pkg/a.java') ?? [])).toEqual([4]);

    const pkgMap = new Map<string, Set<number>>();
    collectJacocoSourcefileLines(
      'com/app',
      '<sourcefile name="Main.java"><line nr="9" ci="1"/></sourcefile>',
      pkgMap
    );
    expect(Array.from(pkgMap.get('com/app/main.java') ?? [])).toEqual([9]);
  });

  it('isValidGoRange enforces integer, order, positive, and span bounds', () => {
    expect(isValidGoRange(1, 10, 1)).toBe(true);
    expect(isValidGoRange(0, 10, 1)).toBe(false);
    expect(isValidGoRange(10, 5, 1)).toBe(false);
    expect(isValidGoRange(1, 100_000, 1)).toBe(false);
    expect(isValidGoRange(Number.NaN, 2, 1)).toBe(false);
  });

  it('mergeCandidateCoveredLines merges readable candidates and ignores missing ones', () => {
    const file = path.join(tempDir, 'lcov.info');
    fs.writeFileSync(file, 'SF:src/a.ts\nDA:3,1\nend_of_record\n', 'utf-8');
    const target = new Map<string, Set<number>>();
    mergeCandidateCoveredLines(
      tempDir,
      fs.realpathSync(tempDir),
      ['missing.info', 'lcov.info'],
      () => new Map([['src/a.ts', new Set([3])]]),
      target
    );
    expect(Array.from(target.get('src/a.ts') ?? [])).toEqual([3]);
  });

  it('computePolyglotLines and analyzePolyglotBody compute exact line ranges and metrics', () => {
    expect(computePolyglotLines(9, 12, 4)).toEqual({ line: 10, endLine: 13 });
    expect(computePolyglotLines(undefined, undefined, 3)).toEqual({ line: 1, endLine: 3 });

    const metrics = analyzePolyglotBody('def run(x):\n    return x + 1', '.py');
    expect(metrics.loc).toBe(2);
    expect(metrics.cyclomatic).toBe(1);
    expect(metrics.maintainability).toBeGreaterThan(50);
  });

  it('extractModifierPrefix strips comments, attributes, and parameter list', () => {
    expect(extractModifierPrefix('[Obsolete("internal")] public void Exec(InternalDto internal)')).toBe(
      'public void Exec'
    );
    expect(extractModifierPrefix('/* private */ @Deprecated public void run()')).toBe('public void run');
  });

  it('resolveTsFunctionVisibility classifies exported and local functions directly', () => {
    const project = getSharedProject();
    const sf = createTempSourceFile(project, 'export function pub() {} function priv() {}', 'sample.ts');
    try {
      const exportedNodes = new Set<Node>(Array.from(sf.getExportedDeclarations().values()).flat());
      const fns = sf.getFunctions();
      expect(resolveTsFunctionVisibility(fns[0], exportedNodes)).toBe('public');
      expect(resolveTsFunctionVisibility(fns[1], exportedNodes)).toBe('non-public');
    } finally {
      sf.forget();
    }
  });

  it('applyIndirectCoverageScope validates enum values and fails closed', () => {
    const policy = createDefaultQualityPolicy();
    applyIndirectCoverageScope(policy, 'all');
    expect(policy.indirect_coverage_scope).toBe('all');
    applyIndirectCoverageScope(policy, undefined);
    expect(policy.indirect_coverage_scope).toBe('all');
    expect(() => applyIndirectCoverageScope(policy, 'bad')).toThrow(/Fail-Closed/i);
  });

  it('isIndirectCoverageAllowed and isFunctionSatisfiedByTests enforce scope and direct refs', () => {
    const base: AnalysisResult = {
      functionName: 'helper',
      filePath: 'src/a.ts',
      relPath: 'src/a.ts',
      line: 1,
      endLine: 4,
      loc: 4,
      cyclomatic: 1,
      cognitive: 0,
      maintainability: 90,
      codeSmells: [],
      status: 'PASS',
      violations: [],
      visibility: 'non-public',
    };
    const pub: AnalysisResult = { ...base, visibility: 'public' };
    const undef: AnalysisResult = { ...base, visibility: undefined };
    expect(isIndirectCoverageAllowed(base, 'non-public')).toBe(true);
    expect(isIndirectCoverageAllowed(pub, 'non-public')).toBe(false);
    expect(isIndirectCoverageAllowed(undef, 'non-public')).toBe(false);
    expect(isIndirectCoverageAllowed(pub, 'all')).toBe(true);
    expect(isIndirectCoverageAllowed(base, 'none')).toBe(false);

    const cov = new Map<string, Set<number>>([['src/a.ts', new Set([2])]]);
    const noTests = [preSanitizeTestFile('')];
    const directRef = [preSanitizeTestFile('expect(helper()).toBe(1);')];
    expect(isFunctionSatisfiedByTests(base, 'helper', 'non-public', cov, noTests)).toBe(true);
    expect(isFunctionSatisfiedByTests(pub, 'helper', 'non-public', cov, noTests)).toBe(false);
    expect(isFunctionSatisfiedByTests(pub, 'helper', 'non-public', cov, directRef)).toBe(true);
  });

  it('remediates HIGH #1: caps cumulative Go coverprofile expansion and rejects non-digit tokens', () => {
    expect(parseGoCoverLineRange('pkg/a.go:1e1.1,20.1 1 1')).toBeNull();
    expect(parseGoCoverLineRange('pkg/a.go:0x1.1,2.1 1 1')).toBeNull();
    expect(parseGoCoverLineRange('pkg/a.go:1.1,2.1 1 +1')).toBeNull();

    const lines = ['mode: set'];
    for (let i = 0; i < 12; i++) {
      lines.push(`pkg/f${i}.go:1.1,50000.1 1 1`);
    }
    const map = parseGoCoverProfileLines(lines.join('\n'));
    let total = 0;
    for (const s of map.values()) total += s.size;
    expect(total).toBe(MAX_TOTAL_GO_COVER_LINES);
  });

  it('remediates HIGH #2 & LOW: balanced annotation/attribute stripping and Rust extern "C"fn', () => {
    expect(extractModifierPrefix('@Custom(a = helper("private")) public void pay() {')).toBe('public void pay');
    expect(classifyPolyglotVisibility('@Custom(a = helper("private")) public void pay() {', 'pay', '.java')).toBe('public');
    expect(classifyPolyglotVisibility('[Attr(a = new[] { "private" })] public void Pay()', 'Pay', '.cs')).toBe('public');
    expect(classifyPolyglotVisibility('pub extern "C"fn ffi()', 'ffi', '.rs')).toBe('public');
  });

  it('remediates MEDIUM #3: classifies exported TS object-literal properties and methods as public', () => {
    const code = [
      'export const svc = { pay: () => 1, charge() { return 2; } };',
      'const priv = { helper: () => 3 };',
    ].join('\n');
    const fns = extractFunctionsTypeScriptAst(code, 'obj.ts');
    const byName = new Map(fns.map((f) => [f.functionName, f.visibility]));
    expect(byName.get('pay')).toBe('public');
    expect(byName.get('charge')).toBe('public');
    expect(byName.get('helper')).toBe('non-public');
  });

  it('remediates MEDIUM #4: prepends standalone preceding modifier line in polyglot scanner', () => {
    const csCode = 'public\nvoid Pay()\n{\n  return;\n}\n';
    const csFns = extractFunctionsPolyglot(csCode, 'src/Pay.cs');
    expect(csFns.find((f) => f.functionName === 'Pay')?.visibility).toBe('public');

    const rsCode = 'pub\nfn run() { 1 }\n';
    const rsFns = extractFunctionsPolyglot(rsCode, 'src/lib.rs');
    expect(rsFns.find((f) => f.functionName === 'run')?.visibility).toBe('public');
  });

  it('remediates MEDIUM #5: tryCandidates confines candidates to realRoot', () => {
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg096-tc-'));
    try {
      const extFile = path.join(outsideDir, 'lcov.info');
      fs.writeFileSync(extFile, 'SF:a.ts\nDA:1,1\nend_of_record\n', 'utf-8');
      fs.mkdirSync(path.join(tempDir, 'coverage'), { recursive: true });
      const linkPath = path.join(tempDir, 'coverage', 'lcov.info');
      let linked = false;
      try {
        fs.symlinkSync(extFile, linkPath, 'file');
        linked = true;
      } catch {
        linked = false;
      }
      if (!linked) return;
      const res = tryCandidates(tempDir, ['coverage/lcov.info'], () => ({
        linesPct: 100,
        branchesPct: 100,
        functionsPct: 100,
        source: 'coverage/lcov.info',
        format: 'lcov',
      }), false);
      expect(res).toBeNull();
    } finally {
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });

  it('remediates MEDIUM #6: strips XML comments and handles quoted > inside attributes', () => {
    expect(stripXmlComments('<a/><!-- <package name="fake"> --><b></b>')).toBe('<a/><b></b>');
    expect(findTagCloseIndex('<package name="a>b">', 0)).toBe(19);
    const xml =
      '<report><!-- <package name="ghost"><sourcefile name="G.java"><line nr="1" ci="9"/></sourcefile></package> -->' +
      '<package name="real>pkg"><sourcefile name="Real.java"><line nr="7" ci="1"/></sourcefile></package></report>';
    const map = parseJacocoCoveredLines(xml);
    expect(map.has('ghost/g.java')).toBe(false);
    expect(Array.from(map.get('real>pkg/real.java') ?? [])).toEqual([7]);
  });

  it('directly covers classifyJvmOrDotNetVisibility, readNextXmlBlock, and walkTestResultsCobertura', () => {
    expect(classifyJvmOrDotNetVisibility('public void Run', '.cs')).toBe('public');
    expect(classifyJvmOrDotNetVisibility('internal void Run', '.cs')).toBe('non-public');
    expect(classifyJvmOrDotNetVisibility('fun run', '.kt')).toBe('public');
    expect(classifyJvmOrDotNetVisibility('void run', '.java')).toBe('non-public');

    const next = readNextXmlBlock('<package name="a">body</package>', '<package', '</package>', 0);
    expect(next.done).toBe(false);
    expect(next.block?.body).toBe('body');
    expect(readNextXmlBlock('<other/>', '<package', '</package>', 0).done).toBe(true);

    const covPath = path.join(tempDir, 'svc', 'TestResults', 'g1', 'coverage.cobertura.xml');
    fs.mkdirSync(path.dirname(covPath), { recursive: true });
    fs.writeFileSync(covPath, '<coverage/>', 'utf-8');
    const found: string[] = [];
    walkTestResultsCobertura(tempDir, tempDir, fs.realpathSync(tempDir), [], found);
    expect(found).toEqual(['svc/TestResults/g1/coverage.cobertura.xml']);
  });

  it('directly covers resolveTsMemberVisibility, isExportedTsVariable, and resolveMethodOrAccessorVisibility', () => {
    const project = getSharedProject();
    const sf = createTempSourceFile(
      project,
      [
        'export const pubFn = () => 1;',
        'const privFn = () => 2;',
        'export class Svc { public ok() {} private secret() {} }',
        'export const obj = { act() { return 1; } };',
      ].join('\n'),
      'direct.ts'
    );
    try {
      const exportedNodes = new Set<Node>(Array.from(sf.getExportedDeclarations().values()).flat());
      const varDecls = sf.getVariableDeclarations();
      expect(isExportedTsVariable(varDecls[0].getInitializer()!, exportedNodes)).toBe(true);
      expect(isExportedTsVariable(varDecls[1].getInitializer()!, exportedNodes)).toBe(false);

      const methods = sf.getClasses()[0].getMethods();
      expect(resolveTsMemberVisibility(methods[0])).toBe('public');
      expect(resolveTsMemberVisibility(methods[1])).toBe('non-public');
      expect(resolveMethodOrAccessorVisibility(methods[0], exportedNodes)).toBe('public');
      expect(resolveMethodOrAccessorVisibility(methods[1], exportedNodes)).toBe('non-public');

      const objMethod = varDecls[2].getInitializerIfKindOrThrow(SyntaxKind.ObjectLiteralExpression).getPropertyOrThrow('act');
      expect(resolveMethodOrAccessorVisibility(objMethod, exportedNodes)).toBe('public');
      expect(getMemberNameText(methods[0])).toBe('ok');
      expect(isTsMemberAccessorOrMethod(methods[0])).toBe(true);
      expect(isInExportedObjectLiteral(objMethod, exportedNodes)).toBe(true);
      expect(resolveExpressionVisibility(varDecls[0].getInitializer()!, exportedNodes)).toBe('public');
      expect(resolveExpressionVisibility(varDecls[1].getInitializer()!, exportedNodes)).toBe('non-public');
    } finally {
      sf.forget();
    }
  });

  it('directly exercises low-level scanner and coverage-normalizer helpers', () => {
    expect(skipQuoted('"a\\"b"x', 0)).toBe(5);
    expect(skipBalanced('(a(")"))x', 0, '(', ')')).toBe(7);
    expect(skipAnnotation('@Ann(a = 1) pub', 0)).toBe(10);
    expect(classifyRustVisibility('pub fn run')).toBe('public');
    expect(classifyRustVisibility('fn helper')).toBe('non-public');
    expect(computePythonEndLine(10, ['def f():', '  return 1', ''])).toBe(11);
    expect(updateParenDepth('def f(a,', 0)).toBe(1);
    expect(updateParenDepth('  b):', 1)).toBe(0);
    expect(findPrecedingModifierLine(['public', '// comment', 'void Pay()'], 2)).toBe('public ');

    const blocks: Array<{ name: string; body: string; startLine: number; endLine?: number; visibility?: 'public' | 'non-public' }> = [];
    finishBlock(
      { currentFn: 'Run', braceCount: 0, fnLines: ['public void Run() {}'], inBlockComment: false, rawTerm: null, startLine: 1, header: 'public void Run()' },
      blocks,
      1,
      '.cs'
    );
    expect(blocks[0].visibility).toBe('public');

    expect(safeStat(path.join(tempDir, 'missing.xml'))).toBeNull();
    expect(readSortedEntries(path.join(tempDir, 'missing-dir'))).toEqual([]);
    const found: string[] = [];
    collectTestResultsEntry(path.join(tempDir, 'TestResults', 'coverage.cobertura.xml'), tempDir, 'coverage.cobertura.xml', true, found);
    expect(found).toEqual(['TestResults/coverage.cobertura.xml']);
  });
});
