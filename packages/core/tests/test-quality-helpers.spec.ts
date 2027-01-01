// Architecture Verification: CMP-083-PDAC-V03-ENGINE
/**
 * Direct Unit Tests for Gate 16 Pure Helpers (@aisdlc/core)
 * Covers every exported helper in test-quality.ts and test-quality-polyglot.ts
 * for clean-CI Gate 1 (require_function_unit_tests) and Gate 16 compliance.
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-01
 * Tag: @CHG-099-AST-ANTI-VACUOUS-TEST-GATE @automated @regression
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { SyntaxKind } from 'ts-morph';
import { afterEach, describe, expect, it } from 'vitest';
import { compileTestPatterns } from '../src/verifiers/test-discovery.js';
import * as tq from '../src/verifiers/test-quality.js';
import * as poly from '../src/verifiers/test-quality-polyglot.js';
import { SPECIALIZED_AGENT_TEMPLATES, injectMissingScripts } from '../src/init/index.js';

describe('CHG-099: Direct Unit Tests for test-quality.ts Helpers', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-tq-helpers-'));
    tmpDirs.push(dir);
    return dir;
  }

  afterEach(() => {
    while (tmpDirs.length > 0) {
      fs.rmSync(tmpDirs.pop()!, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  it('validates diagnostic, path, and sorting helpers', () => {
    expect(tq.sanitizeTestName('user@corp.com test\u0000')).toBe('[REDACTED] test');
    expect(tq.languageForPath('tests/a.spec.ts')).toBe('typescript');
    expect(tq.languageForPath('tests/a.spec.mjs')).toBe('javascript');
    expect(tq.languageForPath('tests/a.txt')).toBeNull();
    expect(tq.isTsJsLanguage('typescript')).toBe(true);
    expect(tq.isTsJsLanguage('python')).toBe(false);

    const v1 = tq.buildTestQualityViolation('TAUTOLOGICAL_ASSERTION', 'a.spec.ts', 10, 't1', 'typescript');
    const v2 = tq.buildTestQualityViolation('ASSERTIONLESS_TEST', 'b.spec.ts', 2, 't2', 'typescript');
    const v3 = tq.buildTestQualityViolation('ASSERTIONLESS_TEST', 'a.spec.ts', 5, 't3', 'typescript');
    expect(tq.compareViolations(v1, v2)).toBeLessThan(0);
    expect(tq.compareViolations(v2, v1)).toBeGreaterThan(0);
    expect(tq.compareViolations(v3, v1)).toBeLessThan(0);

    const root = makeTmpDir();
    const nested = path.join(root, 'tests', 'unit.spec.ts');
    expect(tq.toPosixRelative(root, nested)).toBe('tests/unit.spec.ts');
    expect(tq.readSortedEntries(path.join(root, 'missing-dir'))).toEqual([]);
  });

  it('validates confined discovery helpers (registerCandidateFile, walkTestDirectory, discoverConfinedTestFiles, analyzeDiscoveredFile)', () => {
    const root = makeTmpDir();
    const specPath = path.join(root, 'tests', 'ok.spec.ts');
    fs.mkdirSync(path.dirname(specPath), { recursive: true });
    fs.writeFileSync(specPath, "import { expect, it } from 'vitest';\nit('ok', () => { expect(process.cwd().length).toBeGreaterThan(0); });\n");

    const state = {
      rootDir: path.resolve(root),
      matcher: compileTestPatterns(undefined, false),
      files: [] as tq.ConfinedTestFile[],
      violations: [] as ReturnType<typeof tq.buildTestQualityViolation>[],
    };
    tq.registerCandidateFile(state, 'tests/ok.spec.ts', specPath);
    expect(state.files).toHaveLength(1);

    const state2 = {
      rootDir: path.resolve(root),
      matcher: compileTestPatterns(undefined, false),
      files: [] as tq.ConfinedTestFile[],
      violations: [] as ReturnType<typeof tq.buildTestQualityViolation>[],
    };
    tq.walkTestDirectory(state2, state2.rootDir);
    expect(state2.files.map((f) => f.relPath)).toEqual(['tests/ok.spec.ts']);

    const discovered = tq.discoverConfinedTestFiles(root);
    expect(discovered.files).toHaveLength(1);
    expect(discovered.violations).toEqual([]);

    const analyzed = tq.analyzeDiscoveredFile(discovered.files[0]);
    expect(analyzed.testsAnalyzed).toBe(1);
    expect(analyzed.violations).toEqual([]);

    const missing = tq.analyzeDiscoveredFile({
      relPath: 'tests/missing.spec.ts',
      fullPath: path.join(root, 'tests', 'missing.spec.ts'),
      language: 'typescript',
    });
    expect(missing.violations[0]?.code).toBe('UNSAFE_TEST_PATH');

    const byLang = tq.analyzeContentByLanguage(
      { relPath: 'tests/test_ok.py', fullPath: '', language: 'python' },
      'def test_py():\n    assert run_sut() > 0\n'
    );
    expect(byLang.testsAnalyzed).toBe(1);
    expect(byLang.findings).toEqual([]);
  });

  it('validates ts-morph AST test extraction, helpers, folding, tautology, catch, and SUT coupling helpers', () => {
    const project = tq.getTestQualityProject();
    const sf = project.createSourceFile(
      '/helper-unit-test.ts',
      [
        "import assert from 'node:assert/strict';",
        "import { expect, it } from 'vitest';",
        "import { sut } from './sut.js';",
        'function assertCustom(v: number) { expect(v).toBe(1); }',
        'const expectArrow = (v: number) => { expect(v).toBe(2); };',
        "it('full check', () => {",
        '  const a = 1 + 1;',
        '  let b = !false;',
        '  let c = 0;',
        '  c += 1;',
        '  c++;',
        '  const x = sut(a, c);',
        '  expect(x).toBe(x);',
        '  expect(b).toBeTruthy();',
        '  assert.strictEqual(a, 2);',
        '  try { sut(1); } catch (e) { void e; }',
        '  try { sut(2); } finally { try { sut(3); } catch {} }',
        '  assertCustom(x);',
        '  expectArrow(x);',
        '});',
      ].join('\n'),
      { overwrite: true }
    );

    try {
      const cases = tq.collectTestCases(sf);
      expect(cases).toHaveLength(1);
      const tc = cases[0];
      expect(tc.name).toBe('full check');

      const calls = sf.getDescendantsOfKind(SyntaxKind.CallExpression);
      const itCall = calls.find((c) => c.getExpression().getText() === 'it')!;
      expect(tq.chainNames(itCall.getExpression())).toEqual(['it']);
      expect(tq.isTestChain(['it', 'each'])).toBe(true);
      expect(tq.isTestChain(['it', 'skip'])).toBe(false);
      expect(tq.readTestName(itCall)).toBe('full check');
      expect(tq.toTsTestCase(itCall)?.name).toBe('full check');

      const candidates = tq.collectHelperCandidates(sf);
      expect(candidates.has('assertCustom')).toBe(true);
      expect(candidates.has('expectArrow')).toBe(true);

      const helpers = tq.collectAssertingHelpers(sf);
      expect(helpers.has('assertCustom')).toBe(true);
      expect(helpers.has('expectArrow')).toBe(true);

      const fwNames = tq.collectFrameworkImportNames(sf);
      expect(fwNames.has('expect')).toBe(true);
      expect(fwNames.has('assert')).toBe(true);

      const reassigned = tq.collectReassignedNames(tc.fn);
      expect(reassigned.has('c')).toBe(true);
      expect(reassigned.has('b')).toBe(false);

      const bindings = tq.collectTsLiteralBindings(tc.fn);
      expect(bindings.get('a')?.value).toBe(2);
      expect(bindings.get('b')?.value).toBe(true);
      expect(bindings.has('c')).toBe(false);

      expect(tq.foldIdentifier('undefined', bindings)?.value).toBeUndefined();
      expect(tq.foldIdentifier('a', bindings)?.value).toBe(2);

      const fnCalls = tc.fn.getDescendantsOfKind(SyntaxKind.CallExpression);
      const expectSelfCall = fnCalls.find((c) => c.getText() === 'expect(x).toBe(x)')!;
      const expectTruthyCall = fnCalls.find((c) => c.getText() === 'expect(b).toBeTruthy()')!;
      const assertEqCall = fnCalls.find((c) => c.getText() === 'assert.strictEqual(a, 2)')!;

      expect(tq.isAssertionCall(expectSelfCall, helpers)).toBe(true);
      expect(tq.containsAssertion(tc.fn, helpers)).toBe(true);
      expect(tq.isExpectTautology(expectSelfCall, bindings)).toBe(true);
      expect(tq.isExpectTautology(expectTruthyCall, bindings)).toBe(true);
      expect(tq.isNodeAssertTautology(assertEqCall, bindings)).toBe(true);
      expect(tq.findTautologyLine(tc.fn)).not.toBeNull();

      const expectCallee = expectSelfCall.getExpression();
      const parsed = tq.parseExpectChain(expectCallee.asKindOrThrow(SyntaxKind.PropertyAccessExpression).getExpression());
      expect(parsed?.negated).toBe(false);
      expect(tq.isSelfReference(parsed?.actual, expectSelfCall.getArguments()[0])).toBe(true);
      expect(tq.equalityVerdict(parsed?.actual, expectSelfCall.getArguments()[0], bindings)).toBe(true);
      expect(tq.matcherVerdict('toBeTruthy', expectTruthyCall.getArguments()[0], undefined, bindings)).toBeNull();

      const binaryNode = tc.fn.getDescendantsOfKind(SyntaxKind.BinaryExpression).find((n) => n.getText() === '1 + 1')!;
      const prefixNode = tc.fn.getDescendantsOfKind(SyntaxKind.PrefixUnaryExpression).find((n) => n.getText() === '!false')!;
      expect(tq.foldTsAtom(binaryNode.getLeft(), bindings)?.value).toBe(1);
      expect(tq.foldTsPrefix(prefixNode, bindings)?.value).toBe(true);
      expect(tq.foldTsBinary(binaryNode, bindings)?.value).toBe(2);
      expect(tq.foldTsLiteral(binaryNode, bindings)?.value).toBe(2);

      const catches = tc.fn.getDescendantsOfKind(SyntaxKind.CatchClause);
      expect(catches).toHaveLength(2);
      expect(tq.isInsideFinallyBlock(catches[0])).toBe(false);
      expect(tq.isInsideFinallyBlock(catches[1])).toBe(true);
      const voidStmt = catches[0].getBlock().getStatements()[0];
      expect(tq.isNoopStatementNode(voidStmt)).toBe(true);
      expect(tq.isNoopExpression(voidStmt.asKindOrThrow(SyntaxKind.ExpressionStatement).getExpression())).toBe(true);
      expect(tq.findSwallowedCatchLine(tc.fn)).not.toBeNull();

      const declared = tq.collectDeclaredNames(tc.fn);
      expect(declared.has('a')).toBe(true);
      expect(tq.hasDynamicImport(tc.fn)).toBe(false);
      expect(tq.hasNoSutCoupling(tc.fn, fwNames)).toBe(false);
      const sutId = tc.fn.getDescendantsOfKind(SyntaxKind.Identifier).find((i) => i.getText() === 'sut')!;
      expect(tq.isReferenceIdentifier(sutId, tc.fn)).toBe(true);

      const findings = tq.analyzeTestCase(tc, { helpers, frameworkNames: fwNames });
      expect(findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
      expect(findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');

      const sfAnalysis = tq.analyzeTestSourceFile(sf);
      expect(sfAnalysis.testsAnalyzed).toBe(1);
      expect(sfAnalysis.findings.length).toBeGreaterThanOrEqual(2);
    } finally {
      project.removeSourceFile(sf);
    }

    const directTs = tq.analyzeTsJsTestSource("import { it } from 'vitest'; it('e', () => {});", '.ts');
    expect(directTs.findings[0]?.code).toBe('TRIVIAL_EMPTY_TEST');
  });
});

describe('CHG-099: Direct Unit Tests for test-quality-polyglot.ts Helpers', () => {
  it('validates linear comment/string stripping helpers', () => {
    expect(poly.lineEnd('abc\ndef', 0)).toBe(3);
    expect(poly.matchCommentEnd('# py\nx', 0, 'python')).toBe(4);
    expect(poly.matchCommentEnd('/* c */x', 0, 'go')).toBe(7);
    expect(poly.scanQuotedEnd('"hi"x', 1, '"')).toBe(4);
    expect(poly.scanVerbatimEnd('@"a""b"x', 1)).toBe(7);
    expect(poly.isRustCharLiteral("'a'x", 0)).toBe(true);
    expect(poly.isRustCharLiteral("'static", 0)).toBe(false);
    expect(poly.isTripleQuoteStart('"""doc"""', 0, 'python', '"')).toBe(true);
    expect(poly.matchQuotedEnd('"ok"', 0, 'java', '"')).toBe(4);
    expect(poly.matchStringEnd('`raw`', 0, 'go')).toBe(5);
    expect(poly.matchOpaqueSpan('// c\nx', 0, 'go')?.kind).toBe('comment');
    expect(poly.blankSpan('"abc"', 'string')).toBe('"   "');
    expect(poly.stripCommentsAndStringsLinear('x = "assert True" # c\ny = 1', 'python')).toContain('y = 1');
  });

  it('validates literal folding and bracket/line indexing helpers', () => {
    expect(poly.isTruthy(1)).toBe(true);
    expect(poly.isTruthy(0)).toBe(false);
    expect(poly.evaluateEqualityBinary('===', 1, 1)?.value).toBe(true);
    expect(poly.evaluateLogicalBinary('&&', true, false)?.value).toBe(false);
    expect(poly.evaluateBinaryLiteral('&&', true, false)?.value).toBe(false);
    expect(poly.evaluateNumericBinary('*', 3, 4)?.value).toBe(12);
    expect(poly.evaluateNumericBinary('<=', 2, 3)?.value).toBe(true);
    expect(poly.evaluateBinaryLiteral('+', 2, 3)?.value).toBe(5);
    expect(poly.evaluateBinaryLiteral('===', 'a', 'a')?.value).toBe(true);
    expect(poly.stripOuterParens('((1 + 1))')).toBe('1 + 1');

    const bindings = poly.collectLiteralBindings('a = 2\nb = a + 3\nc = 1\nc = 2\n');
    expect(poly.collectAssignmentCounts('a = 1\na += 1\n').get('a')).toBe(3);
    expect(bindings.get('a')?.value).toBe(2);
    expect(bindings.get('b')?.value).toBe(5);
    expect(bindings.has('c')).toBe(false);

    expect(poly.foldAtom('True', bindings)?.value).toBe(true);
    expect(poly.foldUnary('not False', bindings)?.value).toBe(true);
    expect(poly.foldBinary('a + 1', bindings)?.value).toBe(3);
    expect(poly.foldPolyLiteral('(a + 1)', bindings)?.value).toBe(3);

    expect(poly.findMatchingBrace('{ a { b } }', 0)).toBe(10);
    expect(poly.findMatchingParen('(a, (b))', 0)).toBe(7);
    expect(poly.splitTopLevelArgs('a, fn(1, 2), c')).toEqual(['a', 'fn(1, 2)', 'c']);

    const idx = poly.buildLineIndex('l1\nl2\nl3');
    expect(poly.lineAt(idx, 0)).toBe(1);
    expect(poly.lineAt(idx, 4)).toBe(2);
    expect(poly.countNewlines('a\nb\nc')).toBe(2);
  });

  it('validates test block extraction and defect detection helpers across polyglot languages', () => {
    expect(poly.lastCallName('public void AddsValues(int x)')).toBe('AddsValues');
    expect(poly.lastParamsText('public void AddsValues(int x)')).toBe('int x');

    const goSrc = 'func TestSum(t *testing.T) {\n  assert.Equal(t, 1, 1)\n}';
    const goIdx = poly.buildLineIndex(goSrc);
    const goBlocks = poly.extractGoBlocks(goSrc, goIdx);
    expect(goBlocks).toHaveLength(1);
    expect(poly.lineInBlock(goBlocks[0], 3)).toBe(2);

    const made = poly.makeBraceBlock(goSrc, goIdx, { name: 'TestSum', start: 0, open: goSrc.indexOf('{'), attrs: '', params: '' });
    expect(made.name).toBe('TestSum');

    const javaSrc = '@Disabled\n@Test\nvoid skipped() {}\n@Test\nvoid active() { assertEquals(1, 1); }';
    const javaIdx = poly.buildLineIndex(javaSrc);
    expect(poly.isSkippedTest(javaSrc, javaSrc.indexOf('@Test'), '@Test')).toBe(true);
    const javaBlocks = poly.extractMarkerBlocks(javaSrc, javaIdx, 'java');
    expect(javaBlocks.map((b) => b.name)).toEqual(['active']);

    const pySrc = '@pytest.mark.unit\ndef test_py():\n    try:\n        run()\n    except Exception:\n        pass\n    finally:\n        try:\n            clean()\n        except Exception:\n            pass\n';
    const pyLines = pySrc.split('\n');
    expect(poly.indentOf('    x')).toBe(4);
    expect(poly.pythonBlockEnd(pyLines, 1, 0)).toBeGreaterThan(2);
    expect(poly.pythonDecorators(pyLines, 1)).toContain('@pytest.mark.unit');
    const pyDefMatch = /^([ \t]*)(?:async[ \t]+)?def[ \t]+(test\w*)[ \t]*\(([^)]*)\)[^:\n]*:[ \t]*(.*)$/.exec(pyLines[1])!;
    expect(poly.buildPythonTestBlock(pyLines, 1, pyDefMatch, '@pytest.mark.unit').block.name).toBe('test_py');
    const pyBlocks = poly.extractPythonBlocks(pySrc);
    expect(pyBlocks).toHaveLength(1);
    expect(poly.extractTestBlocks(pySrc, 'python')).toHaveLength(1);

    expect(poly.isBodyTrivial('pass\n')).toBe(true);
    expect(poly.isNoopStatement('pass')).toBe(true);
    expect(poly.isNoopBlockText('  return; ')).toBe(true);
    expect(poly.findFinallyRanges('try {} finally { try {} catch {} }')).toHaveLength(1);
    expect(poly.findBraceSwallowOffset('try { x(); } catch {}')).toBeGreaterThan(0);
    expect(poly.findBraceSwallowOffset('try { x(); } finally { try { y(); } catch {} }')).toBe(-1);

    const pyBodyLines = pyBlocks[0].body.split('\n');
    const exceptIdx = pyBodyLines.findIndex((l) => l.includes('except'));
    const finallyExceptIdx = pyBodyLines.findLastIndex((l) => l.includes('except'));
    expect(poly.isPythonInFinally(pyBodyLines, exceptIdx)).toBe(false);
    expect(poly.isPythonInFinally(pyBodyLines, finallyExceptIdx)).toBe(true);
    const m = /^([ \t]*)except\b[^\n]*:[ \t]*(.*)$/.exec(pyBodyLines[exceptIdx])!;
    expect(poly.isNoopPythonHandler(pyBodyLines, exceptIdx, m)).toBe(true);
    expect(poly.findPythonSwallowOffset(pyBlocks[0].body)).toBeGreaterThan(0);
    expect(poly.findSwallowedOffset(pyBlocks[0].body, 'python')).toBeGreaterThan(0);

    expect(poly.classifyAssertionName('Assert.False')).toBe('false');
    expect(poly.classifyAssertionName('assert!')).toBe('true');
    expect(poly.classifyAssertionName('assertEquals')).toBe('eq');

    const callSites = poly.findCallAssertSites('assertEquals(1, 1);');
    expect(callSites).toHaveLength(1);
    const stmtSites = poly.findStatementAssertSites('    assert 1 == 1');
    expect(stmtSites).toHaveLength(1);

    const emptyMap = new Map<string, poly.FoldedLiteral>();
    expect(poly.isSelfComparison('x', 'x')).toBe(true);
    expect(poly.isTautologicalEquality('1', '1', emptyMap)).toBe(true);
    expect(poly.isTautologicalAssertion('true', ['true'], emptyMap)).toBe(true);
    expect(poly.findTautologyOffset('assertEquals(1, 1);')).toBe(0);

    expect(poly.hasAssertionPrimitive(javaBlocks[0])).toBe(true);
    expect(poly.hasNoSutCoupling(javaBlocks[0])).toBe(true);
    expect(poly.toFinding('TAUTOLOGICAL_ASSERTION', javaBlocks[0], 5).code).toBe('TAUTOLOGICAL_ASSERTION');

    const blockFindings = poly.analyzeTestBlock(javaBlocks[0], 'java');
    expect(blockFindings.some((f) => f.code === 'TAUTOLOGICAL_ASSERTION')).toBe(true);

    const full = poly.analyzePolyglotTestSource(javaSrc, 'java');
    expect(full.testsAnalyzed).toBe(1);
    expect(full.findings.length).toBeGreaterThan(0);
  });

  it('registers verify:test-quality in STANDARD_AISDLC_SCRIPTS and mandates Gate 16 in SPECIALIZED_AGENT_TEMPLATES (TSK-099-04)', () => {
    const scripts: Record<string, string> = {};
    expect(injectMissingScripts(scripts)).toBe(true);
    expect(scripts['verify:test-quality']).toBe('aisdlc verify test-quality');
    for (const id of ['agent-qa-engineer', 'agent-developer', 'agent-auditor', 'agent-adversary']) {
      const tpl = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === id);
      expect(tpl, `Missing template ${id}`).toBeDefined();
      expect(tpl!.body).toContain('verify test-quality');
      expect(tpl!.body).toContain('verify_test_quality');
    }
  });
});
