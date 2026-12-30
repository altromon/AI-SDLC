// Architecture Verification: CMP-083-PDAC-V03-ENGINE
/**
 * RED Phase Unit, Contract, Security & Privacy Test Suite for CHG-099 (@aisdlc/core)
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION,
 *        SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS,
 *        TSK-099-01, TSK-099-02
 * Tag: @CHG-099-AST-ANTI-VACUOUS-TEST-GATE @automated @regression
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as core from '../src/index.js';

interface TestQualityViolation {
  code:
    | 'TAUTOLOGICAL_ASSERTION'
    | 'ASSERTIONLESS_TEST'
    | 'SWALLOWED_EXCEPTION'
    | 'TRIVIAL_EMPTY_TEST'
    | 'NO_SUT_COUPLING_TEST'
    | 'FILE_SIZE_LIMIT_EXCEEDED'
    | 'UNSAFE_TEST_PATH';
  file: string;
  line: number;
  testName: string;
  language: 'typescript' | 'javascript' | 'python' | 'go' | 'rust' | 'csharp' | 'java';
  message: string;
}

interface TestQualityVerificationResult {
  success: boolean;
  filesScanned: number;
  testsAnalyzed: number;
  violationsCount: number;
  violations: TestQualityViolation[];
}

type VerifyTestQualityFn = (opts: { rootDir: string }) => TestQualityVerificationResult;
type SanitizeTestNameFn = (raw: string) => string;
type StripCommentsFn = (source: string, language: string) => string;

function getVerifyTestQuality(): VerifyTestQualityFn {
  const fn = (core as Record<string, unknown>).verifyTestQuality as VerifyTestQualityFn | undefined;
  expect(typeof fn, 'verifyTestQuality must be exported from @aisdlc/core').toBe('function');
  return fn!;
}

function getSanitizeTestName(): SanitizeTestNameFn {
  const fn = (core as Record<string, unknown>).sanitizeTestName as SanitizeTestNameFn | undefined;
  expect(typeof fn, 'sanitizeTestName must be exported from @aisdlc/core').toBe('function');
  return fn!;
}

function getStripCommentsAndStringsLinear(): StripCommentsFn {
  const fn = (core as Record<string, unknown>).stripCommentsAndStringsLinear as StripCommentsFn | undefined;
  expect(typeof fn, 'stripCommentsAndStringsLinear must be exported from @aisdlc/core').toBe('function');
  return fn!;
}

describe('CHG-099: Dedicated Gate 16 Polyglot AST Anti-Vacuous Test Quality Verifier (@aisdlc/core)', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tmpDirs.push(dir);
    return dir;
  }

  function writeRel(root: string, relPath: string, content: string): string {
    const full = path.join(root, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
    return full;
  }

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const dir = tmpDirs.pop()!;
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  // =========================================================================
  // 1. TS/JS Native ts-morph AST — Nominal & Exemptions
  // =========================================================================
  describe('TS/JS Native ts-morph AST: Nominal, Fixtures, Finally Cleanup, Local Asserting Helpers & BDD Runner', () => {
    it('@nominal passes meaningful TS/JS tests including fixture strings, finally catch cleanup, local assertValid helper, executeBddFeature, and skipped/todo tests', () => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-ts-nom-');

      writeRel('src/sut.ts' ? dir : dir, 'src/sut.ts', 'export const compute = (n: number): number => n * 2;\n');
      writeRel(
        dir,
        'tests/nominal.spec.ts',
        [
          "import * as fs from 'node:fs';",
          "import { describe, expect, it, test } from 'vitest';",
          "import { compute } from '../src/sut.js';",
          "import { executeBddFeature } from '@aisdlc/core';",
          '',
          'function assertValid(actual: number, expected: number): void {',
          '  expect(actual).toBe(expected);',
          '}',
          '',
          "describe('nominal TS/JS tests', () => {",
          "  it('accepts string and template-literal fixtures containing vacuous snippets', () => {",
          '    const s1 = "expect(true).toBe(true); try { x(); } catch {}";',
          '    const s2 = `it("empty", () => {}); expect(1+1).toBe(2);`;',
          '    expect(compute(s1.length + s2.length)).toBeGreaterThan(20);',
          '  });',
          '',
          "  it('exempts cleanup catch inside finally block', () => {",
          '    const val = compute(4);',
          '    try {',
          '      expect(val).toBe(8);',
          '    } finally {',
          "      try { fs.rmSync('tmp-nonexistent', { force: true }); } catch {}",
          '    }',
          '  });',
          '',
          "  test('recognizes strictly file-local asserting helper assertValid()', () => {",
          '    assertValid(compute(3), 6);',
          '  });',
          '',
          "  it('recognizes executeBddFeature as a BDD runner assertion primitive', async () => {",
          "    await executeBddFeature('tests/features/sample.feature', {} as never, { rootDir: '.' });",
          '  });',
          '',
          "  it.each([[2, 4], [5, 10]])('parameterized %i -> %i', (input, expected) => {",
          '    expect(compute(input)).toBe(expected);',
          '  });',
          '',
          "  it.skip('skipped vacuous test is ignored', () => {});",
          "  it.todo('todo test is ignored');",
          '});',
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success, JSON.stringify(res.violations)).toBe(true);
      expect(res.filesScanned).toBe(1);
      expect(res.testsAnalyzed).toBe(5);
      expect(res.violationsCount).toBe(0);
      expect(res.violations).toEqual([]);
    });
  });

  // =========================================================================
  // 2. TS/JS Native ts-morph AST — Fail-Closed Defect Matrices
  // =========================================================================
  describe('TS/JS Native ts-morph AST: Fail-Closed Defect Detection Matrices', () => {
    it.each([
      ['literal equality expect(true).toBe(true)', 'expect(true).toBe(true);'],
      ['binary literal folding expect(1+1).toBe(2)', 'expect(1 + 1).toBe(2);'],
      ['unary literal folding expect(!false).toBe(true)', 'expect(!false).toBe(true);'],
      ['const primitive folding', 'const ok = true; expect(ok).toBe(true);'],
      ['unreassigned let primitive folding', 'let ok = true; expect(ok).toBe(true);'],
      ['self-comparison expect(x).toBe(x)', 'const x = compute(3); expect(x).toBe(x);'],
      ['negated literal matcher expect(true).not.toBe(false)', 'expect(true).not.toBe(false);'],
      ['unary literal matcher expect(null).toBeNull()', 'expect(null).toBeNull();'],
      ['unary literal matcher expect(1).toBeDefined()', 'expect(1).toBeDefined();'],
      ['node assert.ok(true)', 'assert.ok(true);'],
      ['node assert.strictEqual(1, 1)', 'assert.strictEqual(1, 1);'],
    ])('@invalid detects TAUTOLOGICAL_ASSERTION for %s', (_label, body) => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-ts-taut-');
      writeRel(
        dir,
        'tests/tautology.spec.ts',
        [
          "import assert from 'node:assert/strict';",
          "import { expect, it } from 'vitest';",
          "import { compute } from '../src/sut.js';",
          `it('tautology case', () => { const _ref = compute(1); void _ref; ${body} });`,
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'TAUTOLOGICAL_ASSERTION')).toBe(true);
      expect(res.violations[0]?.language).toBe('typescript');
    });

    it.each([
      ['calling verifySecrets without asserting its result', 'verifySecrets({ rootDir: "." });'],
      ['calling checkPolicy without asserting', 'checkPolicy({ rootDir: "." });'],
      ['calling non-asserting local assertNoop helper', 'assertNoop(compute(2));'],
      ['plain computation with no assertions', 'const r = compute(5); void r;'],
    ])('@invalid detects ASSERTIONLESS_TEST for %s', (_label, body) => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-ts-noassert-');
      writeRel(
        dir,
        'tests/assertionless.spec.ts',
        [
          "import { it } from 'vitest';",
          "import { compute, verifySecrets, checkPolicy } from '../src/sut.js';",
          'function assertNoop(v: number): void { void v; }',
          `it('assertionless case', () => { ${body} });`,
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'ASSERTIONLESS_TEST')).toBe(true);
    });

    it.each([
      ['empty catch {}', 'try { compute(1); } catch {}'],
      ['comment-only catch', 'try { compute(1); } catch (e) { /* ignore */ }'],
      ['void e catch', 'try { compute(1); } catch (e) { void e; }'],
      ['return-only catch', 'try { compute(1); } catch { return; }'],
      ['console.log-only catch', 'try { compute(1); } catch (e) { console.log(e); }'],
    ])('@invalid detects SWALLOWED_EXCEPTION for %s', (_label, tryCatchBlock) => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-ts-swallow-');
      writeRel(
        dir,
        'tests/swallow.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "import { compute } from '../src/sut.js';",
          `it('swallows error', () => { ${tryCatchBlock}\n expect(compute(2)).toBe(4); });`,
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'SWALLOWED_EXCEPTION')).toBe(true);
    });

    it.each([
      ['empty arrow body () => {}', "it('empty arrow', () => {});"],
      ['comment-only body', "it('comment only', () => { /* TODO */ });"],
    ])('@invalid detects TRIVIAL_EMPTY_TEST for %s', (_label, testCode) => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-ts-empty-');
      writeRel(dir, 'tests/empty.spec.ts', `import { it } from 'vitest';\n${testCode}\n`);

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'TRIVIAL_EMPTY_TEST')).toBe(true);
    });

    it('@invalid detects NO_SUT_COUPLING_TEST when test only asserts local literal/constant arithmetic with zero external SUT references', () => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-ts-nosut-');
      writeRel(
        dir,
        'tests/decoupled.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "it('never touches any SUT or runtime API', () => {",
          '  const items = [1, 2, 3];',
          '  const count = items.length;',
          '  expect(count).toBe(3);',
          '});',
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'NO_SUT_COUPLING_TEST')).toBe(true);
    });
  });

  // =========================================================================
  // 3. Polyglot 5 Ecosystems (Python, Go, Rust, C#, Java)
  // =========================================================================
  describe('Polyglot 5 Ecosystems (Python, Go, Rust, C#, Java): Nominal & Fail-Closed', () => {
    it.each([
      [
        'python',
        'tests/test_calc.py',
        [
          'from app.calc import add',
          '',
          'def test_add_with_fixture_string():',
          '    fixture = "assert True; except: pass"',
          '    result = add(len(fixture), 2)',
          '    assert result > 2',
        ].join('\n'),
      ],
      [
        'go',
        'tests/calc_test.go',
        [
          'package calc',
          'import "testing"',
          'func TestAdd(t *testing.T) {',
          '    fixture := "assert.True(t, true)"',
          '    got := Add(len(fixture), 1)',
          '    if got <= 1 {',
          '        t.Fatalf("unexpected %d", got)',
          '    }',
          '}',
        ].join('\n'),
      ],
      [
        'rust',
        'tests/calc_test.rs',
        [
          '#[test]',
          'fn test_add() {',
          '    let fixture = "assert!(true)";',
          '    let got = calc::add(fixture.len(), 1);',
          '    assert_eq!(got, fixture.len() + 1);',
          '}',
        ].join('\n'),
      ],
      [
        'csharp',
        'tests/CalcTests.cs',
        [
          'using Xunit;',
          'public class CalcTests {',
          '    [Fact]',
          '    public void AddsValues() {',
          '        var fixture = "Assert.True(true)";',
          '        var got = Calc.Add(fixture.Length, 1);',
          '        Assert.Equal(fixture.Length + 1, got);',
          '    }',
          '}',
        ].join('\n'),
      ],
      [
        'java',
        'tests/CalcTest.java',
        [
          'import org.junit.jupiter.api.Test;',
          'import static org.junit.jupiter.api.Assertions.assertEquals;',
          'public class CalcTest {',
          '    @Test',
          '    void addsValues() {',
          '        String fixture = "assertEquals(1, 1)";',
          '        int got = Calc.add(fixture.length(), 1);',
          '        assertEquals(fixture.length() + 1, got);',
          '    }',
          '}',
        ].join('\n'),
      ],
    ])('@nominal passes valid %s test file (%s) with fixture strings', (_lang, relPath, source) => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-poly-nom-');
      writeRel(dir, relPath, source);

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success, JSON.stringify(res.violations)).toBe(true);
      expect(res.filesScanned).toBe(1);
      expect(res.testsAnalyzed).toBe(1);
      expect(res.violationsCount).toBe(0);
    });

    it.each([
      [
        'python local constant-folded tautology',
        'tests/test_bad.py',
        'def test_const_fold():\n    ok = True\n    assert ok\n',
        'TAUTOLOGICAL_ASSERTION',
      ],
      [
        'python swallowed exception except: pass',
        'tests/test_swallow.py',
        'def test_swallow():\n    try:\n        run_sut()\n    except Exception:\n        pass\n    assert run_sut() is not None\n',
        'SWALLOWED_EXCEPTION',
      ],
      [
        'python trivial empty body pass',
        'tests/test_empty.py',
        'def test_empty():\n    pass\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'python assertionless test',
        'tests/test_noassert.py',
        'def test_noassert():\n    verify_secrets(".")\n',
        'ASSERTIONLESS_TEST',
      ],
      [
        'go literal tautology',
        'tests/bad_test.go',
        'package p\nimport "testing"\nfunc TestTaut(t *testing.T) {\n    _ = RunSut()\n    assert.True(t, true)\n}\n',
        'TAUTOLOGICAL_ASSERTION',
      ],
      [
        'go trivial empty test',
        'tests/empty_test.go',
        'package p\nimport "testing"\nfunc TestEmpty(t *testing.T) {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'go assertionless test',
        'tests/noassert_test.go',
        'package p\nimport "testing"\nfunc TestNoAssert(t *testing.T) {\n    _ = RunSut()\n}\n',
        'ASSERTIONLESS_TEST',
      ],
      [
        'rust assert_eq!(1, 1) tautology',
        'tests/bad_test.rs',
        '#[test]\nfn test_taut() {\n    let _x = sut::run();\n    assert_eq!(1, 1);\n}\n',
        'TAUTOLOGICAL_ASSERTION',
      ],
      [
        'rust trivial empty test',
        'tests/empty_test.rs',
        '#[test]\nfn test_empty() {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'csharp Assert.True(true) tautology',
        'tests/BadTests.cs',
        'using Xunit;\npublic class BadTests {\n    [Fact]\n    public void Taut() {\n        var x = Sut.Run();\n        Assert.True(true);\n    }\n}\n',
        'TAUTOLOGICAL_ASSERTION',
      ],
      [
        'csharp empty catch swallowed exception',
        'tests/SwallowTests.cs',
        'using Xunit;\npublic class SwallowTests {\n    [Fact]\n    public void Swallows() {\n        try { Sut.Run(); } catch {}\n        Assert.NotNull(Sut.Run());\n    }\n}\n',
        'SWALLOWED_EXCEPTION',
      ],
      [
        'java assertEquals(1, 1) tautology',
        'tests/BadTest.java',
        'import org.junit.jupiter.api.Test;\npublic class BadTest {\n    @Test\n    void taut() {\n        Object x = Sut.run();\n        assertEquals(1, 1);\n    }\n}\n',
        'TAUTOLOGICAL_ASSERTION',
      ],
      [
        'java empty catch swallowed exception',
        'tests/SwallowTest.java',
        'import org.junit.jupiter.api.Test;\npublic class SwallowTest {\n    @Test\n    void swallows() {\n        try { Sut.run(); } catch (Exception e) {}\n        assertNotNull(Sut.run());\n    }\n}\n',
        'SWALLOWED_EXCEPTION',
      ],
    ])('@invalid detects %s (%s -> %s)', (_label, relPath, source, expectedCode) => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-poly-bad-');
      writeRel(dir, relPath, source);

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(
        res.violations.some((v) => v.code === expectedCode),
        `Expected ${expectedCode}, got ${JSON.stringify(res.violations)}`
      ).toBe(true);
    });
  });

  // =========================================================================
  // 4. Security Confinement, Size Cap, ReDoS Bounds & Pure-Static
  // =========================================================================
  describe('Security: Confinement, .git Denylist, 2 MiB Cap, Linear ReDoS Bounds & Pure-Static', () => {
    it('@security fails closed with UNSAFE_TEST_PATH on symlink escape and skips .git/ files', () => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-sec-root-');
      const ext = makeTmpDir('aisdlc-tq-sec-ext-');

      writeRel(ext, 'escape.spec.ts', "import { expect, it } from 'vitest'; it('x', () => { expect(true).toBe(true); });\n");
      writeRel(dir, '.git/hooks/evil.spec.ts', "it('git', () => {});\n");
      fs.mkdirSync(path.join(dir, 'tests'), { recursive: true });
      fs.symlinkSync(ext, path.join(dir, 'tests', 'linked-outside'), 'junction');

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'UNSAFE_TEST_PATH')).toBe(true);
      const serialized = JSON.stringify(res);
      expect(serialized).not.toContain(ext);
      expect(serialized).not.toContain('escape.spec.ts');
      expect(serialized).not.toContain('.git/hooks/evil.spec.ts');
    });

    it('@security @boundary fails closed with FILE_SIZE_LIMIT_EXCEEDED on test files > 2 MiB', () => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-sec-size-');
      const oversized = `// ${'X'.repeat(2 * 1024 * 1024 + 512)}\n`;
      writeRel(dir, 'tests/huge.spec.ts', oversized);

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'FILE_SIZE_LIMIT_EXCEEDED')).toBe(true);
    });

    it('@security stripCommentsAndStringsLinear completes in linear time on pathological payloads and preserves line counts', () => {
      const strip = getStripCommentsAndStringsLinear();
      const payload = `${'/* '.repeat(4000)}${' */'.repeat(4000)}\nconst s = "${'a'.repeat(50000)}";\n// comment\nline4`;
      const t0 = Date.now();
      const stripped = strip(payload, 'go');
      expect(Date.now() - t0).toBeLessThan(1000);
      expect(stripped.split('\n').length).toBe(payload.split('\n').length);
      expect(stripped).toContain('line4');
    });

    it('@security never executes top-level side effects inside analyzed test files', () => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-sec-static-');
      const marker = path.join(dir, 'executed-side-effect.txt');
      writeRel(
        dir,
        'tests/side_effect.spec.ts',
        [
          "import * as fs from 'node:fs';",
          "import { expect, it } from 'vitest';",
          `fs.writeFileSync(${JSON.stringify(marker)}, 'PWNED');`,
          "it('static only', () => { expect(fs.existsSync('nonexistent')).toBe(false); });",
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(true);
      expect(fs.existsSync(marker)).toBe(false);
    });
  });

  // =========================================================================
  // 5. Privacy: Diagnostic Minimization & sanitizeTestName
  // =========================================================================
  describe('Privacy: Workspace-Relative POSIX Paths, Zero Source/Secret Echo & sanitizeTestName', () => {
    it('@privacy emits only workspace-relative POSIX paths and zero raw test source, credentials, or emails', () => {
      const verifyTestQuality = getVerifyTestQuality();
      const dir = makeTmpDir('aisdlc-tq-priv-');
      writeRel(
        dir,
        'tests/nested/leak.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "it('tests alice@example.com with Bearer sk_live_SUPER_SECRET_099', () => {",
          '  const apiKey = "TOP_SECRET_BODY_LITERAL_099";',
          '  const email = "bob@corp.example";',
          '  expect(apiKey).toBe(apiKey);',
          '  expect(email).toBe(email);',
          '});',
        ].join('\n')
      );

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations[0]?.file).toBe('tests/nested/leak.spec.ts');
      const serialized = JSON.stringify(res);
      expect(serialized).not.toContain(dir);
      expect(serialized).not.toContain(dir.replace(/\\/g, '/'));
      expect(serialized).not.toContain('TOP_SECRET_BODY_LITERAL_099');
      expect(serialized).not.toContain('alice@example.com');
      expect(serialized).not.toContain('bob@corp.example');
      expect(serialized).not.toContain('sk_live_SUPER_SECRET_099');
      expect(serialized).not.toContain('expect(apiKey).toBe(apiKey)');
    });

    it('@privacy @boundary sanitizeTestName strips control chars, redacts emails & tokens, truncates to <= 80 chars, and falls back to <anonymous>', () => {
      const sanitizeTestName = getSanitizeTestName();
      expect(sanitizeTestName('   \n\t\r  ')).toBe('<anonymous>');

      const redacted = sanitizeTestName('login\u0007 for user@example.com with Bearer ghp_1234567890abcdef1234');
      expect(redacted).not.toContain('user@example.com');
      expect(redacted).not.toContain('ghp_1234567890abcdef1234');
      expect(redacted).not.toMatch(/[\u0000-\u001f\u007f]/);

      const longName = sanitizeTestName(`test ${'x'.repeat(150)}`);
      expect(longName.length).toBeLessThanOrEqual(80);
    });
  });
});
