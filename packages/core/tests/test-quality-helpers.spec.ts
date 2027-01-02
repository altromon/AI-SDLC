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

  it('directly tests hardened polyglot lexer and block-extractor helpers', () => {
    expect(poly.rustRawPrefixEnd('r#"hi"#', 0)).toBe(1);
    expect(poly.rustRawPrefixEnd('br#"hi"#', 0)).toBe(2);
    expect(poly.scanRustRawStringEnd('r#"hi"#', 0)).toBe(7);
    expect(poly.isCSharpVerbatimPrefix('@$"x"', 2)).toBe(true);
    expect(poly.isCSharpVerbatimPrefix('"x"', 0)).toBe(false);
    expect(poly.fnv1aHex('a')).toBe(poly.fnv1aHex('a'));
    expect(poly.fnv1aHex('a')).not.toBe(poly.fnv1aHex('b'));
    expect(poly.unquoteStringBody('"""abc"""')).toBe('abc');
    expect(poly.unquoteStringBody('r#"abc"#')).toBe('abc');
    expect(poly.isInterpolatedString('f"{x}"', 1, '"{x}"', 'python')).toBe(true);
    expect(poly.isInterpolatedString('"plain"', 0, '"plain"', 'python')).toBe(false);
    expect(poly.tokenizeStringSpan('"a"', 0, 3, 'python')).toMatch(/^"__STR_[0-9a-f]{8}__"$/);
    expect(poly.findMatchingBracket('[a [b]]', 0, '[', ']')).toBe(6);
    expect(poly.isUnaryMinusPosition('-1', 0)).toBe(true);
    expect(poly.isUnaryMinusPosition('2 - 1', 2)).toBe(false);
    expect(poly.matchOpAt('1 + 2', 2, ['+', '-'])).toBe('+');
    expect(poly.bracketDepthDelta('(')).toBe(1);
    expect(poly.bracketDepthDelta(')')).toBe(-1);
    expect(poly.findTopLevelOperatorSplit('1 + 1 == 2', ['=='])?.left).toBe('1 + 1');

    const javaAttr = '@ParameterizedTest\n@ValueSource(ints = {1, 2})\nvoid ok(int n) { assertEquals(n, sut(n)); }';
    expect(poly.advanceSingleAttribute(javaAttr, 0, 'java')).toBeGreaterThan(0);
    const span = poly.collectAttributeSpan(javaAttr, 0, 'java');
    expect(span.attrs).toContain('@ValueSource');
    expect(poly.findExpressionBodyEnd('Assert.True(true);', 0)).toBe(17);
    const csExpr = '[Fact]\npublic void Bad() => Assert.True(true);';
    expect(poly.findMethodBodyDelimiters(csExpr, csExpr.indexOf(')') + 1, 'csharp')?.bodyStart).toBeGreaterThan(0);
    expect(poly.scanMarkedMethod(csExpr, 0, 'csharp')?.name).toBe('Bad');

    const pyMulti = ['def test_multi(', '    a,', '):', '    pass'];
    expect(poly.matchMultilinePythonDef(pyMulti, 0)?.name).toBe('test_multi');
    expect(poly.buildMultilinePythonBlock(pyMulti, 0, '')?.block.name).toBe('test_multi');
  });

  it('directly tests hardened polyglot dead-code, swallow, DSL tautology, and SUT coupling helpers', () => {
    expect(poly.stripPythonDeadCode('    x = sut()\n    if False:\n        assert x == 1\n')).not.toContain('assert');
    expect(poly.stripBraceDeadCode('if false { assert_eq!(1, 2); }')).not.toContain('assert_eq');
    expect(poly.stripDeadCode('if false { t.Fatal("x") }', 'go')).not.toContain('Fatal');
    expect(poly.stripEmptyControlBlocks('if (e != null) {}')).toBe('');
    expect(poly.isNoopPythonLine('if e:')).toBe(true);
    expect(poly.shouldStripGoTestingArg('assert.Equal', ['t', '1', '1'], 'assert.Equal(t, 1, 1)', new Map())).toBe(true);
    expect(poly.reverseBracketDelta(')')).toBe(1);
    expect(poly.extractLeftOperandBefore('1.Should().Be(1);', 1)).toBe('1');
    expect(poly.classifyDslMatcher('NotBe')).toBe('neq');
    expect(poly.findFluentAssertSites('1.Should().Be(1);')).toHaveLength(1);
    expect(poly.parseNUnitConstraint('1', 'Is.EqualTo(1)')?.kind).toBe('eq');
    expect(poly.findNUnitThatSites('Assert.That(1, Is.EqualTo(1));')).toHaveLength(1);
    expect(poly.findAssertJSites('assertThat(1).isEqualTo(1);')).toHaveLength(1);
    expect(poly.evaluateNumericComparisonKind('gt', 5, 2)).toBe(true);
    expect(poly.isBinaryTautology('neq', ['1', '2'], new Map())).toBe(true);
    expect(poly.isUnaryTautology('null', 'None', new Map())).toBe(true);
    expect(poly.stripPythonLocalMocks('m = MagicMock()\nassert m() == 1')).not.toContain('m(');
  });

  it('directly tests hardened TS/JS AST, helper auditing, and discovery helpers', () => {
    const expectedNorm = process.platform === 'win32' ? 'c:/foo/bar' : 'C:/Foo/Bar';
    expect(tq.normalizeComparePath('C:\\Foo\\Bar\\')).toBe(expectedNorm);
    expect(tq.safeFileSize(path.join(os.tmpdir(), 'definitely-missing-file-099'))).toBeNull();

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-tq-hard-helpers-'));
    try {
      const dummy = path.join(dir, 'readme.md');
      fs.writeFileSync(dummy, '# hi\n');
      expect(tq.isUnsafeSymlinkEntry({ rootDir: dir, matcher: compileTestPatterns(undefined, false) }, 'readme.md', dummy)).toBe(false);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }

    const project = tq.getTestQualityProject();
    const sf = project.createSourceFile(
      '/hardening-helper-unit-test.ts',
      [
        "import { describe, expect, it, test, vi } from 'vitest';",
        "import assert from 'node:assert/strict';",
        "import { sut } from './sut.js';",
        'const mocked = vi.fn().mockReturnValue(1);',
        'function checkOk(v: number) { expect(v).toBe(1); }',
        'function badHelper() { try { expect(1).toBe(1); } catch { const _ = 0; } }',
        'const indirectEmpty = () => {};',
        "describe('suite', () => {",
        "  it.skipIf(true)('skipped', () => {});",
        "  it('indirect', indirectEmpty);",
        "  test('sub', async (t) => { await t.test('inner', () => { expect(sut()).toBe(1); }); });",
        "  it('rich', async () => {",
        '    const arr = [1, 2];',
        '    const obj = { ok: true };',
        '    const tpl = `${1}`;',
        '    let n = 0; n++;',
        '    arr.push(3);',
        '    const cond = sut() ? true : true;',
        '    const orVal = sut() || true;',
        '    const andVal = sut() && false;',
        '    const p = expect(Promise.resolve(1)).resolves.toBe(1);',
        '    await p;',
        '    expect(sut()).toEqual(expect.anything());',
        '    expect(sut()).toMatchObject({});',
        '    expect(5).toBeGreaterThan(2);',
        "    expect('abc').toMatch(/a/);",
        "    expect('abc').toContain('a');",
        '    assert.notEqual(1, 2);',
        '    try { expect(sut()).toBe(1); } finally { try { expect(sut()).toBe(1); } catch {} }',
        '    await Promise.resolve(sut()).catch(() => {});',
        '    if (false) { expect(1).toBe(2); }',
        '    for (const x of []) { expect(x).toBe(1); }',
        '    while (false) { expect(1).toBe(2); }',
        '    const unused = () => expect(1).toBe(2); void unused;',
        '    checkOk(sut()); badHelper();',
        '    return;',
        '  });',
        '});',
      ].join('\n'),
      { overwrite: true }
    );

    try {
      const fw = tq.collectFrameworkImportNames(sf);
      const localFns = tq.collectAllLocalFunctions(sf);
      const mocks = tq.collectModuleMockNames(sf);
      const helpers = tq.collectAssertingHelpers(sf, fw);

      expect(localFns.has('checkOk')).toBe(true);
      expect(mocks.has('mocked')).toBe(true);
      expect(tq.isTopOrDescribeScoped(sf.getFunctions()[0])).toBe(true);
      expect(tq.isMockFactoryInitializer(sf.getVariableDeclarationOrThrow('mocked').getInitializerOrThrow())).toBe(true);
      expect(tq.findEmptySuiteLine(sf)).toBeGreaterThan(0);

      const calls = sf.getDescendantsOfKind(SyntaxKind.CallExpression);
      const skipCall = calls.find((c) => c.getText().startsWith('it.skipIf(true)('))!;
      const indirectCall = calls.find((c) => c.getText().startsWith("it('indirect'"))!;
      const subCall = calls.find((c) => c.getText().startsWith("t.test('inner'"))!;
      expect(tq.isConditionalSkipCall(skipCall)).toBe(true);
      expect(tq.resolveTestCallback(indirectCall, localFns)).not.toBeNull();
      expect(tq.isEnclosingTestParam(subCall, 't')).toBe(true);
      expect(tq.isSubtestChain(subCall, ['t', 'test'])).toBe(true);

      const cases = tq.collectTestCases(sf, localFns);
      const subTc = cases.find((c) => c.name === 'sub')!;
      const richTc = cases.find((c) => c.name === 'rich')!;
      expect(tq.hasSubtestInvocation(subTc.fn)).toBe(true);
      expect(tq.checkTestCaseAssertions(richTc, { helpers, frameworkNames: fw, localFns, moduleMocks: mocks }, localFns, mocks)).toBeDefined();

      expect(tq.isPlainObject({ a: 1 })).toBe(true);
      expect(tq.deepObjectEqual({ a: 1 }, { a: 1 })).toBe(true);
      expect(tq.deepLiteralEqual([1, { a: 2 }], [1, { a: 2 }])).toBe(true);
      expect(tq.foldOrShortCircuit({ value: true }, null)?.value).toBe(true);
      expect(tq.foldAndShortCircuit({ value: false }, null)?.value).toBe(false);
      expect(tq.foldShortCircuit('||', null, { value: true })?.value).toBe(true);
      expect(tq.relationalVerdict('toBeGreaterThan', 5, 2)).toBe(true);
      expect(tq.containOrLengthVerdict('toContain', 'abc', 'a')).toBe(true);
      expect(tq.binaryExtendedVerdict('toHaveLength', [1, 2], 2)).toBe(true);

      const bindings = tq.collectTsLiteralBindings(richTc.fn);
      const arrNode = richTc.fn.getDescendantsOfKind(SyntaxKind.ArrayLiteralExpression)[0];
      const objNode = richTc.fn.getDescendantsOfKind(SyntaxKind.ObjectLiteralExpression)[0];
      const tplNode = richTc.fn.getDescendantsOfKind(SyntaxKind.TemplateExpression)[0];
      const condNode = richTc.fn.getDescendantsOfKind(SyntaxKind.ConditionalExpression)[0];
      expect(tq.unwrapTsNode(arrNode)).toBe(arrNode);
      expect(tq.foldArrayLiteral(arrNode, bindings)?.value).toEqual([1, 2]);
      expect(tq.foldObjectProperty(objNode.getProperties()[0], bindings)?.[0]).toBe('ok');
      expect(tq.foldObjectLiteral(objNode, bindings)?.value).toEqual({ ok: true });
      expect(tq.foldTemplateExpression(tplNode, bindings)?.value).toBe('1');
      expect(tq.foldTsConditional(condNode, bindings)?.value).toBe(true);
      const propAccess = richTc.fn.getDescendantsOfKind(SyntaxKind.PropertyAccessExpression).find((p) => p.getText() === 'arr.push')!;
      expect(tq.rootIdentifierName(propAccess)).toBe('arr');
      expect(tq.foldTsPropertyAccess(propAccess, bindings)).toBeNull();

      const mutSet = new Set<string>();
      tq.collectUnaryUpdateRoots(richTc.fn, mutSet);
      tq.collectMutationCallRoots(richTc.fn, mutSet);
      expect(mutSet.has('n')).toBe(true);
      expect(mutSet.has('arr')).toBe(true);

      const richCalls = richTc.fn.getDescendantsOfKind(SyntaxKind.CallExpression);
      const promiseResCall = richCalls.find((c) => c.getText() === 'Promise.resolve(1)')!;
      const anythingCall = richCalls.find((c) => c.getText() === 'expect.anything()')!;
      const matchObjCall = richCalls.find((c) => c.getText().includes('toMatchObject({})'))!;
      const matchReCall = richCalls.find((c) => c.getText().includes('toMatch(/a/)'))!;
      const notEqCall = richCalls.find((c) => c.getText() === 'assert.notEqual(1, 2)')!;
      const resolvesExpect = richCalls.find((c) => c.getText() === 'expect(Promise.resolve(1)).resolves.toBe(1)')!;
      const catchPromise = richCalls.find((c) => c.getText().includes('.catch(() => {})'))!;

      expect(tq.unwrapPromiseStaticArg(promiseResCall, 'resolves')?.getText()).toBe('1');
      expect(tq.isUniversalMatcherArg(anythingCall)).toBe(true);
      expect(tq.isEmptyObjectArg(matchObjCall.getArguments()[0])).toBe(true);
      expect(tq.regexMatcherVerdict('abc', matchReCall.getArguments()[0], bindings)).toBe(true);
      expect(tq.extendedMatcherVerdict('toMatchObject', undefined, matchObjCall.getArguments()[0], bindings)).toBe(true);
      expect(tq.inequalityLiteralVerdict(notEqCall.getArguments()[0], notEqCall.getArguments()[1], bindings)).toBe(true);
      expect(tq.isVarConsumedAsPromise('p', richTc.fn)).toBe(true);
      expect(tq.nextPromiseChainParent(promiseResCall, promiseResCall)).toBeNull();
      expect(tq.isDirectPromiseConsumer(richTc.fn.getDescendantsOfKind(SyntaxKind.AwaitExpression)[0], richTc.fn)).toBe(true);
      expect(tq.isPromiseConsumed(resolvesExpect, richTc.fn)).toBe(true);
      expect(tq.isUnawaitedAsyncExpect(resolvesExpect, richTc.fn)).toBe(false);
      expect(tq.isExpectMatcherCall(matchReCall, richTc.fn)).toBe(true);
      expect(tq.isFrameworkMethodAssertion(['expect', 'fail'], richTc.fn, fw)).toBe(true);
      expect(tq.isSwallowedPromiseCatch(catchPromise)).toBe(true);

      const badFn = localFns.get('badHelper')!;
      const varStmt = badFn.getDescendantsOfKind(SyntaxKind.VariableStatement)[0];
      expect(tq.isNoopVariableStatement(varStmt)).toBe(true);
      const innerCatch = richTc.fn.getDescendantsOfKind(SyntaxKind.CatchClause)[0];
      expect(tq.catchTryHasAssertion(innerCatch, helpers)).toBe(true);
      expect(tq.collectCalledLocalHelpers(richTc.fn, localFns)).toContain('badHelper');
      expect(tq.findRecursiveHelperDefect(richTc.fn, localFns, helpers, 'tautology')).not.toBeNull();
      expect(tq.isNonSutIdentifier('Math', new Set(), fw, mocks)).toBe(true);
      expect(tq.helperHasSutCoupling('checkOk', fw, localFns, mocks, new Set())).toBe(false);

      const reach = tq.traverseReachable(richTc.fn, bindings);
      expect(reach.calls.length).toBeGreaterThan(0);
      const st: tq.ReachState = {
        scope: richTc.fn,
        bindings,
        localClosures: new Map(),
        visitedClosures: new Set(),
        calls: [],
        identifiers: [],
        hasThrow: false,
      };
      const retStmt = richTc.fn.getDescendantsOfKind(SyntaxKind.ReturnStatement)[0];
      expect(tq.isTerminatingStatement(retStmt)).toBe(true);
      tq.walkBlockStatements([retStmt], st);
      tq.walkIfNode(richTc.fn.getDescendantsOfKind(SyntaxKind.IfStatement)[0], st);
      tq.walkIterLoopNode(richTc.fn.getDescendantsOfKind(SyntaxKind.ForOfStatement)[0], st);
      tq.walkCondLoopNode(richTc.fn.getDescendantsOfKind(SyntaxKind.WhileStatement)[0], st);
      tq.walkDeclarationNode(richTc.fn.getDescendantsOfKind(SyntaxKind.VariableDeclaration)[0], st);
      tq.walkControlNode(richTc.fn.getDescendantsOfKind(SyntaxKind.IfStatement)[0], st);
      tq.walkCallCallee(notEqCall.getExpression(), st);
      tq.walkCallArgument(notEqCall.getArguments()[0], notEqCall, false, false, st);
      tq.walkCallNode(notEqCall, st);
      tq.walkReachNode(retStmt, st);
      expect(st.calls.length).toBeGreaterThan(0);

      expect(tq.isMutableFoldedObject({ value: { ok: true } })).toBe(true);
      expect(tq.isMutableFoldedObject({ value: 42 })).toBe(false);
      expect(tq.collectPassedObjectRoots(richTc.fn)).toBeInstanceOf(Set);
      expect(tq.isVacuousUniversalCall('toEqual', [anythingCall])).toBe(true);
      expect(tq.isVacuousUniversalCall('toHaveBeenCalledWith', [anythingCall, matchObjCall.getArguments()[0]])).toBe(false);
      expect(tq.isVacuousUniversalCall('toHaveBeenCalledWith', [anythingCall])).toBe(true);
      expect(tq.collectLocalVarInitializers(sf)).toBeInstanceOf(Map);
      expect(tq.extractTableExpr(skipCall)).toBeUndefined();
    } finally {
      project.removeSourceFile(sf);
    }
  });

  it('guards all 4 TS/JS false-positive regression controls (pass-by-ref mutation, multi-arg expect.anything, predicate JSON.parse catch, it.each SUT table)', () => {
    // FP #1: pass-by-reference mutation of local object/array passed to SUT
    const fp1 = tq.analyzeTsJsTestSource(
      [
        "import { expect, it } from 'vitest';",
        "import { walkConfinedSources } from '../src/sut.js';",
        "it('tracks pass-by-ref state', () => {",
        '  const state = { truncated: false };',
        '  walkConfinedSources(state);',
        '  expect(state.truncated).toBe(false);',
        '});',
      ].join('\n'),
      '.ts'
    );
    expect(fp1.findings).toEqual([]);

    // FP #2: toHaveBeenCalledWith(expect.anything(), concreteArg) is valid; all-anything is tautological
    const fp2Valid = tq.analyzeTsJsTestSource(
      [
        "import { expect, it } from 'vitest';",
        "import { mocks } from '../src/sut.js';",
        "it('checks concrete second arg', () => {",
        "  expect(mocks.writeReport).toHaveBeenCalledWith(expect.anything(), { outputDir: '/out' });",
        '});',
      ].join('\n'),
      '.ts'
    );
    expect(fp2Valid.findings).toEqual([]);

    const fp2Vacuous = tq.analyzeTsJsTestSource(
      [
        "import { expect, it } from 'vitest';",
        "import { mocks } from '../src/sut.js';",
        "it('all anything is vacuous', () => {",
        '  expect(mocks.writeReport).toHaveBeenCalledWith(expect.anything());',
        '});',
      ].join('\n'),
      '.ts'
    );
    expect(fp2Vacuous.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

    // FP #3: try { JSON.parse(...) } catch { return false; } inside .find/.filter/.some/.every predicate
    const fp3Src = [
      "import { expect, it } from 'vitest';",
      "import { logSpy } from '../src/sut.js';",
      "it('finds JSON log call via predicate', () => {",
      '  const jsonCall = logSpy.mock.calls.find((call) => {',
      '    try {',
      '      const parsed = JSON.parse(String(call[0]));',
      "      return parsed && typeof parsed.overallStatus === 'string';",
      '    } catch {',
      '      return false;',
      '    }',
      '  });',
      '  expect(jsonCall).toBeDefined();',
      '});',
    ].join('\n');
    const fp3 = tq.analyzeTsJsTestSource(fp3Src, '.ts');
    expect(fp3.findings).toEqual([]);

    const project = tq.getTestQualityProject();
    const fp3Sf = project.createSourceFile('/fp3-pred.ts', fp3Src, { overwrite: true });
    try {
      const tc = tq.collectTestCases(fp3Sf)[0];
      const clause = tc.fn.getDescendantsOfKind(SyntaxKind.CatchClause)[0];
      expect(tq.isPredicateRejectReturn(clause.getBlock().getStatements()[0])).toBe(true);
      expect(tq.findEnclosingPredicateCallback(clause, tc.fn)).not.toBeNull();
      expect(tq.isPredicateParsingCatch(clause, tc.fn, new Set())).toBe(true);
    } finally {
      project.removeSourceFile(fp3Sf);
    }

    // FP #4: it.each(table) referencing SUT-imported constants
    const fp4Src = [
      "import { expect, it } from 'vitest';",
      "import { STARTER_RULES } from '../src/sut.js';",
      'function assertRule(content: string, name: string) { expect(content, name).toContain("Rule"); }',
      "const starterTemplates = [['STARTER_RULES', STARTER_RULES]];",
      "it.each(starterTemplates)('checks %s', (name, content) => { assertRule(content, name); });",
    ].join('\n');
    const fp4 = tq.analyzeTsJsTestSource(fp4Src, '.ts');
    expect(fp4.findings).toEqual([]);

    const fp4Sf = project.createSourceFile('/fp4-table.ts', fp4Src, { overwrite: true });
    try {
      const fw = tq.collectFrameworkImportNames(fp4Sf);
      const localFns = tq.collectAllLocalFunctions(fp4Sf);
      const varInits = tq.collectLocalVarInitializers(fp4Sf);
      const tc = tq.collectTestCases(fp4Sf, localFns)[0];
      expect(tc.tableExpr).toBeDefined();
      expect(tq.nodeHasSutReference(tc.tableExpr!, fw, localFns, varInits, new Set())).toBe(true);
      expect(tq.localVarHasSutReference('starterTemplates', fw, localFns, varInits, new Set(), new Set())).toBe(true);
    } finally {
      project.removeSourceFile(fp4Sf);
    }
  });

  it('directly tests Round 2 hardening helpers (prefixes, post-return, dead branches, expect.soft/poll, module bindings, extended tests)', () => {
    expect(poly.matchPythonPrefixedString('r"abc"', 0)).toBe(6);
    expect(poly.matchCSharpPrefixedString('@"abc"', 0)).toBe(6);
    expect(poly.matchPrefixedStringByLang('r"abc"', 0, 'python')).toBe(6);
    expect(poly.findStatementEnd('return 1;\nfoo();', 6)).toBe(9);
    expect(poly.stripPostReturnBraceCode('sut();\nreturn;\nassert_eq!(1, 2);')).not.toContain('assert_eq');
    expect(poly.findMatchingOpenBrace('{ a { b } }', 10)).toBe(0);
    expect(poly.findPrecedingTryBody('try { assertEquals(1, 2); } catch {}', 28)).toContain('assertEquals');
    expect(poly.findPythonTryBody(['try:', '    assert x == 1', 'except Exception:', '    pass'], 2)).toContain('assert');

    expect(tq.isReadOnlyStdlibCall(['console', 'log'])).toBe(true);
    expect(tq.isReadOnlyStdlibCall(['sut'])).toBe(false);
    expect(tq.seedInheritedBindings(new Map([['X', { value: 42 }]]), new Set(), new Set()).get('X')?.value).toBe(42);

    const project = tq.getTestQualityProject();
    const sf = project.createSourceFile(
      '/r2-helpers.ts',
      [
        "import { expect, test } from 'vitest';",
        "import { sut } from './sut.js';",
        'const MY_CONST = 7;',
        'const myTest = test.extend({});',
        "myTest('r2', async () => {",
        '  const localCheck = () => expect(sut()).toBe(1);',
        '  expect.soft(MY_CONST).toBe(7);',
        '  await expect.poll(() => 1).toBe(1);',
        '  expect(sut() || 1).toBeTruthy();',
        '  await Promise.all([expect(Promise.resolve(1)).resolves.toBe(1)]);',
        '  [].forEach(() => { localCheck(); });',
        '  if (false) { return; }',
        '  return;',
        '  const dead = 1;',
        '  void dead;',
        '});',
      ].join('\n'),
      { overwrite: true }
    );
    try {
      expect(tq.collectModuleLiteralBindings(sf).get('MY_CONST')?.value).toBe(7);
      expect(tq.collectExtendedTestNames(sf).has('myTest')).toBe(true);
      const tc = tq.collectTestCases(sf)[0];
      expect(tq.collectLocalAssertingClosures(tc.fn, new Set()).has('localCheck')).toBe(true);
      const calls = tc.fn.getDescendantsOfKind(SyntaxKind.CallExpression);
      const softCall = calls.find((c) => c.getText() === 'expect.soft(MY_CONST)')!;
      const pollCall = calls.find((c) => c.getText() === 'expect.poll(() => 1)')!;
      const promiseAllCall = calls.find((c) => c.getText().startsWith('Promise.all('))!;
      const forEachCall = calls.find((c) => c.getText().startsWith('[].forEach('))!;
      const orBin = tc.fn.getDescendantsOfKind(SyntaxKind.BinaryExpression).find((b) => b.getText() === 'sut() || 1')!;

      expect(tq.isExpectRootCall(softCall)).toBe(true);
      expect(tq.extractExpectActual(softCall)?.getText()).toBe('MY_CONST');
      expect(tq.unwrapPollCallbackExpr(pollCall.getArguments()[0])?.getText()).toBe('1');
      expect(tq.shortCircuitTruthinessVerdict('toBeTruthy', orBin, new Map())).toBe(true);
      expect(tq.isPromiseAllCall(promiseAllCall)).toBe(true);
      expect(tq.isEmptyArrayIterCall(forEachCall.getExpression())).toBe(true);

      const deadDecl = tc.fn.getDescendantsOfKind(SyntaxKind.VariableStatement).find((s) => s.getText().includes('const dead'))!;
      const bodyBlock = tc.fn.getBody()!;
      expect(tq.hasPrecedingTerminator(deadDecl, bodyBlock)).toBe(true);
      expect(tq.isDeadIfBranch(deadDecl, bodyBlock, new Map())).toBe(false);
      expect(tq.isDeadBranchParent(deadDecl, bodyBlock, new Map())).toBe(true);
      expect(tq.isNodeInDeadCode(deadDecl, tc.fn, new Map())).toBe(true);
      expect(tq.isPromiseCombinatorAccess(softCall, softCall)).toBe(false);
      expect(tq.collectLocalClosureMap(tc.fn).has('localCheck')).toBe(true);
      const myTestInit = sf.getVariableDeclarationOrThrow('myTest').getInitializer();
      expect(tq.isExtendedTestInitializer(myTestInit, new Set(['test']))).toBe(true);
      const tempBindings = new Map<string, poly.FoldedLiteral>();
      tq.bindFoldableDecl('tmp', sf.getVariableDeclarationOrThrow('MY_CONST').getInitializer(), tempBindings, new Set(), new Set());
      expect(tempBindings.get('tmp')?.value).toBe(7);
    } finally {
      project.removeSourceFile(sf);
    }
  });
});
