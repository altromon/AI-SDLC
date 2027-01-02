/**
 * AI-SDLC: Gate 16 (CHG-099) Spot-Audit Hardening RED Test Suite
 * Reproduces Adversary Proofs-of-Break (POB-01..POB-10) and Auditor Polyglot/Discovery defects,
 * alongside positive controls confirming valid real tests produce 0 violations.
 *
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-01
 * Tag: @CHG-099-AST-ANTI-VACUOUS-TEST-GATE @security @regression @automated
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { TestQualityViolationCode } from '../../packages/core/src/types/index.js';
import {
  analyzeTsJsTestSource,
  discoverConfinedTestFiles,
  verifyTestQuality,
} from '../../packages/core/src/verifiers/test-quality.js';
import { analyzePolyglotTestSource } from '../../packages/core/src/verifiers/test-quality-polyglot.js';
import type { PolyglotLanguage } from '../../packages/core/src/verifiers/test-quality-polyglot.js';

const VALID_VIOLATION_CODES: ReadonlySet<TestQualityViolationCode> = new Set([
  'TAUTOLOGICAL_ASSERTION',
  'ASSERTIONLESS_TEST',
  'SWALLOWED_EXCEPTION',
  'TRIVIAL_EMPTY_TEST',
  'NO_SUT_COUPLING_TEST',
  'FILE_SIZE_LIMIT_EXCEEDED',
  'UNSAFE_TEST_PATH',
]);

function tsFixture(body: string, extraImports = ''): string {
  return [
    "import { expect, expectTypeOf, it, test } from 'vitest';",
    "import { sut, sutAsync } from '../src/sut.js';",
    extraImports,
    body,
  ]
    .filter((line) => line.length > 0)
    .join('\n');
}

describe('Gate 16 (CHG-099) Hardening — Adversary POB-01..POB-10 & Auditor Edge Cases', () => {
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
  // 1. POB-01: TS/JS Unchained / Unawaited / Erased Assertions
  // =========================================================================
  describe('POB-01: TS/JS Unchained, Unawaited, Floating, and Type-Erased Assertions', () => {
    it.each([
      [
        'bare expect(sut()) without matcher chain',
        "it('unchained expect', () => { expect(sut()); });",
      ],
      [
        'unawaited expect(sutAsync()).rejects.toThrow()',
        "it('unawaited rejects', async () => { expect(sutAsync()).rejects.toThrow(); });",
      ],
      [
        'unawaited expect(sutAsync()).resolves.toBe(1)',
        "it('unawaited resolves', async () => { expect(sutAsync()).resolves.toBe(1); });",
      ],
      [
        'floating unreturned Promise.resolve(sut()).then(() => expect(1).toBe(2))',
        "it('floating promise', () => { Promise.resolve(sut()).then(() => expect(1).toBe(2)); });",
      ],
      [
        'uninvoked closure containing throw new Error',
        "it('uninvoked throw closure', () => { sut(); const f = () => { throw new Error('never'); }; void f; });",
      ],
      [
        'runtime-erased expectTypeOf as sole assertion',
        "it('erased type assertion', () => { const r = sut(); void r; expectTypeOf(1).toBeNumber(); });",
      ],
    ])('flags %s as ASSERTIONLESS_TEST', (_label, testSnippet) => {
      const res = analyzeTsJsTestSource(tsFixture(testSnippet), '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');
    });

    it('flags await expect(Promise.resolve(1)).resolves.toBe(1) as TAUTOLOGICAL_ASSERTION', () => {
      const src = tsFixture(
        "it('resolves tautology', async () => { const _r = sut(); void _r; await expect(Promise.resolve(1)).resolves.toBe(1); });"
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });

    it('positive control: accepts awaited rejects and returned promise chains with 0 violations', () => {
      const src = tsFixture(
        [
          "it('awaited rejects passes', async () => {",
          "  await expect(sutAsync()).rejects.toThrow('boom');",
          '});',
          "it('returned then chain passes', () => {",
          '  return sutAsync().then((v) => expect(v).toBe(42));',
          '});',
          "it('implicit returned resolves passes', () => expect(sutAsync()).resolves.toBe(42));",
        ].join('\n')
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(3);
      expect(res.findings).toEqual([]);
    });
  });

  // =========================================================================
  // 2. POB-02: TS/JS Local Helper Bypass & Arbitrary .fail()/.assert()/.expect()
  // =========================================================================
  describe('POB-02: TS/JS Local Helper Bypass & Arbitrary Method Names', () => {
    it('flags local helper assertFake() containing a tautological assertion', () => {
      const src = tsFixture(
        [
          'function assertFake() { expect(true).toBe(true); }',
          "it('calls tautological helper', () => { sut(); assertFake(); });",
        ].join('\n')
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.length).toBeGreaterThan(0);
      expect(
        res.findings.some((f) => f.code === 'TAUTOLOGICAL_ASSERTION' || f.code === 'ASSERTIONLESS_TEST')
      ).toBe(true);
    });

    it('flags local helper with dead-code assertion', () => {
      const src = tsFixture(
        [
          'function assertDead(v: number) { if (false) { expect(v).toBe(1); } }',
          "it('calls dead helper', () => { assertDead(sut()); });",
        ].join('\n')
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');
    });

    it('flags local helper that swallows exceptions around its assertion', () => {
      const src = tsFixture(
        [
          'function assertSwallow(v: number) { try { expect(v).toBe(1); } catch {} }',
          "it('calls swallowing helper', () => { assertSwallow(sut()); });",
        ].join('\n')
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(
        res.findings.some((f) => f.code === 'SWALLOWED_EXCEPTION' || f.code === 'ASSERTIONLESS_TEST')
      ).toBe(true);
    });

    it('flags local helper with no SUT coupling when test has no SUT reference', () => {
      const src = [
        "import { expect, it } from 'vitest';",
        'function assertLocalOnly() { const arr = [1, 2]; expect(arr.length).toBe(2); }',
        "it('calls decoupled helper', () => { assertLocalOnly(); });",
      ].join('\n');
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.length).toBeGreaterThan(0);
      expect(
        res.findings.some(
          (f) =>
            f.code === 'NO_SUT_COUPLING_TEST' ||
            f.code === 'TAUTOLOGICAL_ASSERTION' ||
            f.code === 'ASSERTIONLESS_TEST'
        )
      ).toBe(true);
    });

    it.each([
      ['arbitrary obj.fail()', 'const obj = { fail: () => {} }; sut(); obj.fail();'],
      ['arbitrary obj.assert()', 'const obj = { assert: () => {} }; sut(); obj.assert();'],
      ['arbitrary obj.expect()', 'const obj = { expect: () => {} }; sut(); obj.expect();'],
    ])('flags %s as ASSERTIONLESS_TEST', (_label, body) => {
      const src = tsFixture(`it('arbitrary method', () => { ${body} });`);
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');
    });

    it('positive control: accepts valid non-assert-prefixed local helper checkResult(sut()) with 0 violations', () => {
      const src = tsFixture(
        [
          'function checkResult(r: number) { expect(r).toBe(42); }',
          "it('valid local helper', () => { checkResult(sut()); });",
        ].join('\n')
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings).toEqual([]);
    });
  });

  // =========================================================================
  // 3. POB-03: Unreachable / Dead-Code Assertions (TS/JS, Python, Go, Rust)
  // =========================================================================
  describe('POB-03: Unreachable / Dead-Code Assertions across TS/JS, Python, Go, Rust', () => {
    it.each([
      ['if (false) guard', "it('dead if', () => { sut(); if (false) { expect(1).toBe(2); } });"],
      ['code after unconditional return', "it('after return', () => { sut(); return; expect(1).toBe(2); });"],
      ['uninvoked arrow closure', "it('uninvoked closure', () => { sut(); const check = () => expect(1).toBe(2); void check; });"],
      ['for-of over empty array literal', "it('empty loop', () => { sut(); for (const x of []) { expect(x).toBe(1); } });"],
    ])('flags TS/JS dead-code assertion: %s', (_label, testSnippet) => {
      const res = analyzeTsJsTestSource(tsFixture(testSnippet), '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');
    });

    it.each<[string, PolyglotLanguage, string]>([
      [
        'Python if False guard',
        'python',
        'from app import run_sut\ndef test_dead_if():\n    x = run_sut()\n    if False:\n        assert x == 2\n',
      ],
      [
        'Python statement after return',
        'python',
        'from app import run_sut\ndef test_after_return():\n    x = run_sut()\n    return\n    assert x == 2\n',
      ],
      [
        'Go if false guard',
        'go',
        'package p\nimport "testing"\nfunc TestDeadIf(t *testing.T) {\n    _ = RunSut()\n    if false { t.Fatal("never") }\n}\n',
      ],
      [
        'Rust if false guard',
        'rust',
        '#[test]\nfn test_dead_if() {\n    let _x = sut::run();\n    if false { assert_eq!(1, 2); }\n}\n',
      ],
    ])('flags polyglot dead-code assertion: %s', (_label, lang, source) => {
      const res = analyzePolyglotTestSource(source, lang);
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');
    });
  });

  // =========================================================================
  // 4. POB-04: Swallowed Catch / Except across TS/JS, Python, C#, Java
  // =========================================================================
  describe('POB-04: Swallowed Catch / Except across TS/JS, Python, C#, Java', () => {
    it.each([
      ['catch (e) { const _ = e; }', 'try { sut(); } catch (e) { const _ = e; } expect(sut()).toBe(1);'],
      ['catch (e) { if (e) {} }', 'try { sut(); } catch (e) { if (e) {} } expect(sut()).toBe(1);'],
      ['catch { return true; }', 'try { sut(); } catch { return true; } expect(sut()).toBe(1);'],
      ['catch { 0; }', 'try { sut(); } catch { 0; } expect(sut()).toBe(1);'],
      ['Promise.resolve(sut()).catch(() => {})', 'await Promise.resolve(sut()).catch(() => {}); expect(sut()).toBe(1);'],
      ['assertion swallowed inside finally', 'try { sut(); } finally { try { expect(sut()).toBe(1); } catch {} }'],
    ])('flags TS/JS SWALLOWED_EXCEPTION for %s', (_label, body) => {
      const src = tsFixture(`it('swallow', async () => { ${body} });`);
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');
    });

    it.each<[string, PolyglotLanguage, string]>([
      [
        'Python except assigning _ = e',
        'python',
        'from app import run_sut\ndef test_py_discard():\n    try:\n        run_sut()\n    except Exception as e:\n        _ = e\n    assert run_sut() > 0\n',
      ],
      [
        'Python except with if e: pass',
        'python',
        'from app import run_sut\ndef test_py_if_pass():\n    try:\n        run_sut()\n    except Exception as e:\n        if e: pass\n    assert run_sut() > 0\n',
      ],
      [
        'C# catch assigning var _ = e',
        'csharp',
        'using Xunit;\npublic class T {\n    [Fact]\n    public void SwallowDiscard() {\n        try { Sut.Run(); } catch (Exception e) { var _ = e; }\n        Assert.NotNull(Sut.Run());\n    }\n}\n',
      ],
      [
        'C# catch with empty if (e != null) {}',
        'csharp',
        'using Xunit;\npublic class T {\n    [Fact]\n    public void SwallowEmptyIf() {\n        try { Sut.Run(); } catch (Exception e) { if (e != null) {} }\n        Assert.NotNull(Sut.Run());\n    }\n}\n',
      ],
      [
        'Java catch assigning Object x = e',
        'java',
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void swallowAssign() {\n        try { Sut.run(); } catch (Exception e) { Object x = e; }\n        assertNotNull(Sut.run());\n    }\n}\n',
      ],
    ])('flags polyglot SWALLOWED_EXCEPTION for %s', (_label, lang, source) => {
      const res = analyzePolyglotTestSource(source, lang);
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');
    });

    it('positive control: accepts catch blocks that assert on error or rethrow with 0 violations', () => {
      const src = tsFixture(
        [
          "it('asserts caught error', () => {",
          '  try {',
          '    sut();',
          '  } catch (e) {',
          '    expect(e).toBeInstanceOf(Error);',
          '  }',
          '});',
          "it('rethrows caught error', () => {",
          '  try {',
          '    expect(sut()).toBe(1);',
          '  } catch (e) {',
          '    throw e;',
          '  }',
          '});',
        ].join('\n')
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(2);
      expect(res.findings).toEqual([]);
    });
  });

  // =========================================================================
  // 5. POB-05: TS/JS Tautologies
  // =========================================================================
  describe('POB-05: TS/JS Tautological Assertions', () => {
    it.each([
      ['relational literal expect(5).toBeGreaterThan(2)', 'expect(5).toBeGreaterThan(2);', ''],
      ["string literal expect('abc').toContain('a')", "expect('abc').toContain('a');", ''],
      ["regex literal expect('abc').toMatch(/a/)", "expect('abc').toMatch(/a/);", ''],
      ['array length literal expect([1, 2]).toHaveLength(2)', 'expect([1, 2]).toHaveLength(2);', ''],
      ['array literal equality expect([1, 2]).toEqual([1, 2])', 'expect([1, 2]).toEqual([1, 2]);', ''],
      ['object literal equality expect({ a: 1 }).toEqual({ a: 1 })', 'expect({ a: 1 }).toEqual({ a: 1 });', ''],
      ['template literal equality expect(`${1}`).toBe(\'1\')', "expect(`${1}`).toBe('1');", ''],
      ['universal matcher expect(sut()).toEqual(expect.anything())', 'expect(sut()).toEqual(expect.anything());', ''],
      ['empty object matcher expect(sut()).toMatchObject({})', 'expect(sut()).toMatchObject({});', ''],
      ['short-circuit OR expect(sut() || true).toBe(true)', 'expect(sut() || true).toBe(true);', ''],
      ['constant ternary expect(sut() ? true : true).toBe(true)', 'expect(sut() ? true : true).toBe(true);', ''],
      ['comma expression expect((sut(), true)).toBe(true)', 'expect((sut(), true)).toBe(true);', ''],
      ['constant object property const o = { ok: true }; expect(o.ok).toBe(true)', 'const o = { ok: true }; expect(o.ok).toBe(true);', ''],
      ['parenthesized self-ref expect((r)).toBe(r)', 'const r = sut(); expect((r)).toBe(r);', ''],
      ['indexed self-ref expect(r[0]).toBe(r[0])', 'const r = sut(); expect(r[0]).toBe(r[0]);', ''],
      ['node assert.notEqual(1, 2)', 'assert.notEqual(1, 2);', "import assert from 'node:assert/strict';"],
      ['Chai expect(1).to.equal(1)', 'expect(1).to.equal(1);', "import { expect as chaiExpect } from 'chai'; void chaiExpect;"],
    ])('flags TAUTOLOGICAL_ASSERTION for %s', (_label, assertion, extraImport) => {
      const src = tsFixture(
        `it('tautology', () => { const _ref = sut(); void _ref; ${assertion} });`,
        extraImport
      );
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });
  });

  // =========================================================================
  // 6. POB-06: Polyglot Tautologies & DSLs
  // =========================================================================
  describe('POB-06: Polyglot Tautologies & Assertion DSLs', () => {
    it.each<[string, PolyglotLanguage, string]>([
      [
        'Python string literal "a" == "a"',
        'python',
        'from app import run_sut\ndef test_str_eq():\n    _ = run_sut()\n    assert "a" == "a"\n',
      ],
      [
        'Go string literal "a" == "a"',
        'go',
        'package p\nimport "testing"\nfunc TestStrEq(t *testing.T) {\n    _ = RunSut()\n    assert.Equal(t, "a", "a")\n}\n',
      ],
      [
        'Rust string literal "a" == "a"',
        'rust',
        '#[test]\nfn test_str_eq() {\n    let _ = sut::run();\n    assert_eq!("a", "a");\n}\n',
      ],
      [
        'C# string literal "a" == "a"',
        'csharp',
        'using Xunit;\npublic class T {\n    [Fact]\n    public void StrEq() {\n        var _ = Sut.Run();\n        Assert.Equal("a", "a");\n    }\n}\n',
      ],
      [
        'Java string literal "a" == "a"',
        'java',
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void strEq() {\n        Object x = Sut.run();\n        assertEquals("a", "a");\n    }\n}\n',
      ],
      [
        'Rust multi-op constant assert!(1 + 1 == 2)',
        'rust',
        '#[test]\nfn test_multi_op() {\n    let _ = sut::run();\n    assert!(1 + 1 == 2);\n}\n',
      ],
      [
        'C# multi-op constant Assert.True(1 + 1 == 2)',
        'csharp',
        'using Xunit;\npublic class T {\n    [Fact]\n    public void MultiOp() {\n        var _ = Sut.Run();\n        Assert.True(1 + 1 == 2);\n    }\n}\n',
      ],
      [
        'Java multi-op constant assertTrue(1 + 1 == 2)',
        'java',
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void multiOp() {\n        Object x = Sut.run();\n        assertTrue(1 + 1 == 2);\n    }\n}\n',
      ],
      [
        'Rust assert_ne!(1, 2)',
        'rust',
        '#[test]\nfn test_ne() {\n    let _ = sut::run();\n    assert_ne!(1, 2);\n}\n',
      ],
      [
        'Python self.assertNotEqual(1, 2)',
        'python',
        'from app import run_sut\ndef test_not_equal(self):\n    _ = run_sut()\n    self.assertNotEqual(1, 2)\n',
      ],
      [
        'Python self.assertIsNone(None)',
        'python',
        'from app import run_sut\ndef test_is_none(self):\n    _ = run_sut()\n    self.assertIsNone(None)\n',
      ],
      [
        'Go assert.NotEqual(t, 1, 2)',
        'go',
        'package p\nimport "testing"\nfunc TestNotEq(t *testing.T) {\n    _ = RunSut()\n    assert.NotEqual(t, 1, 2)\n}\n',
      ],
      [
        'Go assert.Greater(t, 2, 1)',
        'go',
        'package p\nimport "testing"\nfunc TestGreater(t *testing.T) {\n    _ = RunSut()\n    assert.Greater(t, 2, 1)\n}\n',
      ],
      [
        'Java assertNotEquals(1, 2)',
        'java',
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void notEq() {\n        Object x = Sut.run();\n        assertNotEquals(1, 2);\n    }\n}\n',
      ],
      [
        'Java JUnit 4 3-arg assertEquals("msg", 1, 1)',
        'java',
        'import org.junit.Test;\npublic class T {\n    @Test\n    public void junit4Eq() {\n        Object x = Sut.run();\n        assertEquals("msg", 1, 1);\n    }\n}\n',
      ],
      [
        'Go assert.New(t) with assert.Equal(1, 1)',
        'go',
        'package p\nimport "testing"\nfunc TestAssertNewEq(t *testing.T) {\n    assert := assert.New(t)\n    _ = RunSut()\n    assert.Equal(1, 1)\n}\n',
      ],
      [
        'Go assert.New(t) with assert.True(true, "msg")',
        'go',
        'package p\nimport "testing"\nfunc TestAssertNewTrue(t *testing.T) {\n    assert := assert.New(t)\n    _ = RunSut()\n    assert.True(true, "msg")\n}\n',
      ],
      [
        'C# FluentAssertions 1.Should().Be(1)',
        'csharp',
        'using Xunit;\npublic class T {\n    [Fact]\n    public void FluentTaut() {\n        var _ = Sut.Run();\n        1.Should().Be(1);\n    }\n}\n',
      ],
      [
        'C# NUnit Assert.That(1, Is.EqualTo(1))',
        'csharp',
        'using NUnit.Framework;\npublic class T {\n    [Test]\n    public void NUnitTaut() {\n        var _ = Sut.Run();\n        Assert.That(1, Is.EqualTo(1));\n    }\n}\n',
      ],
      [
        'Java AssertJ assertThat(1).isEqualTo(1)',
        'java',
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void assertJTaut() {\n        Object x = Sut.run();\n        assertThat(1).isEqualTo(1);\n    }\n}\n',
      ],
    ])('flags TAUTOLOGICAL_ASSERTION for %s', (_label, lang, source) => {
      const res = analyzePolyglotTestSource(source, lang);
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });

    it('positive control: distinct string literal comparison against SUT does not falsely flag TAUTOLOGICAL_ASSERTION', () => {
      const res = analyzePolyglotTestSource(
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void realStringCheck() {\n        assertEquals("expected", Sut.label());\n        assertThat(Sut.label()).isEqualTo("expected");\n    }\n}\n',
        'java'
      );
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings).toEqual([]);
    });
  });

  // =========================================================================
  // 7. POB-07: Mock-Only Module Scope & Stdlib-Only No SUT Coupling
  // =========================================================================
  describe('POB-07: Mock-Only Module Scope & Stdlib-Only No SUT Coupling', () => {
    it('flags TS/JS module-scope vi.fn() mock with no SUT import as NO_SUT_COUPLING_TEST', () => {
      const src = [
        "import { expect, it, vi } from 'vitest';",
        'const fn = vi.fn().mockReturnValue(42);',
        "it('tests only its own mock', () => {",
        '  expect(fn()).toBe(42);',
        '});',
      ].join('\n');
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('NO_SUT_COUPLING_TEST');
    });

    it.each([
      ['Math.max(1, 2)', 'expect(Math.max(1, 2)).toBe(2);'],
      ['JSON.parse literal', 'expect(JSON.parse(\'{"a":1}\').a).toBe(1);'],
    ])('flags TS/JS stdlib-only test (%s) with no SUT import', (_label, stmt) => {
      const src = [
        "import { expect, it } from 'vitest';",
        `it('stdlib only', () => { ${stmt} });`,
      ].join('\n');
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(
        res.findings.some((f) => f.code === 'NO_SUT_COUPLING_TEST' || f.code === 'TAUTOLOGICAL_ASSERTION')
      ).toBe(true);
    });

    it.each<[string, PolyglotLanguage, string]>([
      [
        'Python MagicMock with no SUT import',
        'python',
        'from unittest.mock import MagicMock\ndef test_mock():\n    m = MagicMock(return_value=42)\n    assert m() == 42\n',
      ],
      [
        'Python stdlib len([1]) with no SUT import',
        'python',
        'def test_len():\n    assert len([1]) == 1\n',
      ],
      [
        'Go stdlib t.Log / len with no SUT call',
        'go',
        'package p\nimport "testing"\nfunc TestStdlibOnly(t *testing.T) {\n    t.Log("only stdlib")\n    if len("abc") != 3 {\n        t.Fail()\n    }\n}\n',
      ],
      [
        'Rust stdlib vec![1].len() with no SUT call',
        'rust',
        '#[test]\nfn test_vec_len() {\n    assert_eq!(vec![1].len(), 1);\n}\n',
      ],
      [
        'Java stdlib List.of(1).size() with no SUT import',
        'java',
        'import java.util.List;\nimport org.junit.jupiter.api.Test;\nimport static org.junit.jupiter.api.Assertions.assertEquals;\npublic class T {\n    @Test\n    void stdlibOnly() {\n        assertEquals(1, List.of(1).size());\n    }\n}\n',
      ],
    ])('flags polyglot stdlib/mock-only test: %s', (_label, lang, source) => {
      const res = analyzePolyglotTestSource(source, lang);
      expect(res.testsAnalyzed).toBe(1);
      expect(
        res.findings.some((f) => f.code === 'NO_SUT_COUPLING_TEST' || f.code === 'TAUTOLOGICAL_ASSERTION')
      ).toBe(true);
    });

    it('positive control: file importing SUT and calling calc(1) passes with 0 violations', () => {
      const src = [
        "import { expect, it } from 'vitest';",
        "import { calc } from '../../src/calc.js';",
        "it('tests real SUT', () => {",
        '  expect(calc(1)).toBe(2);',
        '});',
      ].join('\n');
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings).toEqual([]);
    });
  });

  // =========================================================================
  // 8. POB-08: Invisible Test Constructs & Skip/Attr Boundary Bugs
  // =========================================================================
  describe('POB-08: Invisible Test Constructs & Skip/Attribute Boundary Bugs', () => {
    it.each([
      ['it.for([1])', "it.for([1])('x', () => {});"],
      ['tagged template it.each', "it.each`a\n1`('x', () => {});"],
      ['it.skipIf(false)', "it.skipIf(false)('x', () => {});"],
      ['it.runIf(true)', "it.runIf(true)('x', () => {});"],
      ['indirect callback variable', "const empty = () => {}; it('x', empty);"],
      ['test.extend({})', "test.extend({})('x', () => {});"],
      ['Mocha specify()', "specify('x', () => {});"],
      ['node:test t.test()', "test('suite', async (t) => { await t.test('sub', () => {}); });"],
    ])('detects vacuous TS/JS construct: %s', (_label, snippet) => {
      const src = [
        "import { it, test } from 'vitest';",
        snippet,
      ].join('\n');
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBeGreaterThanOrEqual(1);
      expect(res.findings.map((f) => f.code)).toContain('TRIVIAL_EMPTY_TEST');
    });

    it.each<[string, PolyglotLanguage, string, TestQualityViolationCode]>([
      [
        'Python multi-line def signature',
        'python',
        'def test_x(\n    a,\n):\n    pass\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Go testify/suite receiver method',
        'go',
        'package p\nfunc (s *MySuite) TestFoo() {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Go unnamed *testing.T parameter',
        'go',
        'package p\nimport "testing"\nfunc TestUnnamed(*testing.T) {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Rust #[rstest] attribute',
        'rust',
        '#[rstest]\nfn bad() {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Rust #[test_case(1)] attribute',
        'rust',
        '#[test_case(1)]\nfn bad(x: i32) {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Rust fn named ignore() must NOT be skipped',
        'rust',
        '#[test]\nfn ignore() {}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Java @TestFactory',
        'java',
        'import org.junit.jupiter.api.TestFactory;\npublic class T {\n    @TestFactory\n    void bad() {}\n}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Java @DisabledOnOs must NOT skip @Test',
        'java',
        'import org.junit.jupiter.api.Test;\nimport org.junit.jupiter.api.condition.DisabledOnOs;\npublic class T {\n    @DisabledOnOs(OS.LINUX)\n    @Test\n    void bad() {}\n}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
      [
        'Java parameter named expected must NOT bypass ASSERTIONLESS_TEST',
        'java',
        'import org.junit.jupiter.api.Test;\npublic class T {\n    @Test\n    void adds(int a, int expected) {\n        sut.add(a);\n    }\n}\n',
        'ASSERTIONLESS_TEST',
      ],
      [
        'C# method named Skip() must NOT be skipped',
        'csharp',
        'using Xunit;\npublic class T {\n    [Fact]\n    public void Skip() {}\n}\n',
        'TRIVIAL_EMPTY_TEST',
      ],
    ])('detects polyglot construct / boundary bug: %s', (_label, lang, source, expectedCode) => {
      const res = analyzePolyglotTestSource(source, lang);
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain(expectedCode);
    });
  });

  // =========================================================================
  // 9. POB-09: Empty / All-Skipped Test Suites & Discovery Scope
  // =========================================================================
  describe('POB-09: Empty / All-Skipped Test Suites & Discovery Scope', () => {
    it.each([
      ['completely empty .spec.ts file', '// empty test file\n'],
      ['empty describe block', "import { describe } from 'vitest';\ndescribe('empty', () => {});\n"],
      [
        '100% it.skip suite',
        "import { expect, it } from 'vitest';\nimport { sut } from '../src/sut.js';\nit.skip('skipped', () => { expect(sut()).toBe(1); });\n",
      ],
    ])('flags %s with a schema-compatible violation', (_label, content) => {
      const dir = makeTmpDir('aisdlc-tq-empty-suite-');
      writeRel(dir, 'tests/empty.spec.ts', content);

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.length).toBeGreaterThan(0);
      for (const v of res.violations) {
        expect(VALID_VIOLATION_CODES.has(v.code)).toBe(true);
      }
      expect(
        res.violations.some((v) => v.code === 'ASSERTIONLESS_TEST' || v.code === 'TRIVIAL_EMPTY_TEST')
      ).toBe(true);
    });

    it('discovers and verifies .spec.mjs, .test.cjs, and .e2e.ts files', () => {
      const dir = makeTmpDir('aisdlc-tq-discovery-');
      writeRel(dir, 'tests/esm.spec.mjs', "import { it } from 'vitest';\nit('empty mjs', () => {});\n");
      writeRel(dir, 'tests/cjs.test.cjs', "const { it } = require('vitest');\nit('empty cjs', () => {});\n");
      writeRel(dir, 'tests/flow.e2e.ts', "import { test } from '@playwright/test';\ntest('empty e2e', async () => {});\n");

      const discovered = discoverConfinedTestFiles(dir);
      const rels = discovered.files.map((f) => f.relPath).sort();
      expect(rels).toEqual(['tests/cjs.test.cjs', 'tests/esm.spec.mjs', 'tests/flow.e2e.ts']);

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.filesScanned).toBe(3);
      expect(res.violations.filter((v) => v.code === 'TRIVIAL_EMPTY_TEST')).toHaveLength(3);
    });

    it('does NOT trigger UNSAFE_TEST_PATH for a benign non-test symlink pointing inside rootDir', () => {
      const dir = makeTmpDir('aisdlc-tq-benign-link-');
      writeRel(dir, 'assets/real/guide.md', '# Guide\n');
      writeRel(
        dir,
        'tests/valid.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "import { calc } from '../src/calc.js';",
          "it('valid', () => { expect(calc(2)).toBe(4); });",
        ].join('\n')
      );
      fs.symlinkSync(path.join(dir, 'assets', 'real'), path.join(dir, 'assets', 'alias'), 'junction');

      const res = verifyTestQuality({ rootDir: dir });
      expect(res.violations.filter((v) => v.code === 'UNSAFE_TEST_PATH')).toEqual([]);
      expect(res.success, JSON.stringify(res.violations)).toBe(true);
    });
  });

  // =========================================================================
  // 10. POB-10 + Polyglot Lexer & Attribute False-Positive Fixes
  // =========================================================================
  describe('POB-10: Polyglot Lexer, Parameterized Attributes & Expression-Bodied Methods', () => {
    it('handles Java @ParameterizedTest with @ValueSource brace initializer (valid -> 0 findings, vacuous -> violation)', () => {
      const validJava = [
        'import org.junit.jupiter.params.ParameterizedTest;',
        'import org.junit.jupiter.params.provider.ValueSource;',
        'public class ParamTest {',
        '    @ParameterizedTest',
        '    @ValueSource(ints = {1, 2})',
        '    void ok(int n) {',
        '        assertEquals(n, sut.calc(n));',
        '    }',
        '}',
      ].join('\n');
      const okRes = analyzePolyglotTestSource(validJava, 'java');
      expect(okRes.testsAnalyzed).toBe(1);
      expect(okRes.findings).toEqual([]);

      const badJava = [
        'import org.junit.jupiter.params.ParameterizedTest;',
        'import org.junit.jupiter.params.provider.ValueSource;',
        'public class ParamTest {',
        '    @ParameterizedTest',
        '    @ValueSource(ints = {1, 2})',
        '    void bad(int n) {',
        '        assertTrue(true);',
        '    }',
        '}',
      ].join('\n');
      const badRes = analyzePolyglotTestSource(badJava, 'java');
      expect(badRes.testsAnalyzed).toBe(1);
      expect(badRes.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });

    it('handles C# [Theory] with [InlineData(new[] { 1, 2 })] brace initializer (valid -> 0 findings, vacuous -> violation)', () => {
      const validCs = [
        'using Xunit;',
        'public class TheoryTests {',
        '    [Theory]',
        '    [InlineData(new[] { 1, 2 })]',
        '    public void Ok(int[] a) {',
        '        Assert.Equal(2, Sut.Count(a));',
        '    }',
        '}',
      ].join('\n');
      const okRes = analyzePolyglotTestSource(validCs, 'csharp');
      expect(okRes.testsAnalyzed).toBe(1);
      expect(okRes.findings).toEqual([]);

      const badCs = [
        'using Xunit;',
        'public class TheoryTests {',
        '    [Theory]',
        '    [InlineData(new[] { 1, 2 })]',
        '    public void Bad(int[] a) {',
        '        Assert.True(true);',
        '    }',
        '}',
      ].join('\n');
      const badRes = analyzePolyglotTestSource(badCs, 'csharp');
      expect(badRes.testsAnalyzed).toBe(1);
      expect(badRes.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });

    it('handles C# expression-bodied test methods (vacuous -> violation, valid -> 0 findings)', () => {
      const badCs = [
        'using Xunit;',
        'public class ExprTests {',
        '    [Fact]',
        '    public void Bad() => Assert.True(true);',
        '}',
      ].join('\n');
      const badRes = analyzePolyglotTestSource(badCs, 'csharp');
      expect(badRes.testsAnalyzed).toBe(1);
      expect(badRes.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

      const goodCs = [
        'using Xunit;',
        'public class ExprTests {',
        '    [Fact]',
        '    public void Good() => Assert.Equal(2, Sut.Add(1, 1));',
        '}',
      ].join('\n');
      const goodRes = analyzePolyglotTestSource(goodCs, 'csharp');
      expect(goodRes.testsAnalyzed).toBe(1);
      expect(goodRes.findings).toEqual([]);
    });

    it('deduplicates stacked C# [TestCase] attributes on the same method (testsAnalyzed === 1)', () => {
      const stackedCs = [
        'using NUnit.Framework;',
        'public class StackedTests {',
        '    [TestCase(1)]',
        '    [TestCase(2)]',
        '    public void Bad(int x) {',
        '        Assert.True(true);',
        '    }',
        '}',
      ].join('\n');
      const res = analyzePolyglotTestSource(stackedCs, 'csharp');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });

    it('handles Rust raw strings containing quotes and braces inside valid tests with 0 findings', () => {
      const rustSrc = [
        '#[test]',
        'fn parses_raw_strings() {',
        '    let s1 = r#" { not a brace } "#;',
        '    let s2 = r#" " } "#;',
        '    let out = sut::parse(s1, s2);',
        '    assert_eq!(out.len(), s1.len() + s2.len());',
        '}',
      ].join('\n');
      const res = analyzePolyglotTestSource(rustSrc, 'rust');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings).toEqual([]);
    });

    it('handles C# verbatim-interpolated strings (@$"..." and $@"...") with multiline braces inside valid tests with 0 findings', () => {
      const csSrc = [
        'using Xunit;',
        'public class VerbatimInterpolatedTests {',
        '    [Fact]',
        '    public void FormatsInterpolatedStrings() {',
        '        var x = Sut.Label();',
        '        var a = @$"line1',
        '            }} {x} ',
        '        ";',
        '        var b = $@" {x} ";',
        '        Assert.Equal(Sut.Expected(), Sut.Combine(a, b));',
        '    }',
        '}',
      ].join('\n');
      const res = analyzePolyglotTestSource(csSrc, 'csharp');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings).toEqual([]);
    });
  });

  // =========================================================================
  // 11. Round 2 Adversary Hardening (R2-POB-01..R2-POB-07)
  // =========================================================================
  describe('Round 2 Adversary Hardening (R2-POB-01..R2-POB-07)', () => {
    it('R2-POB-01: flags TS/JS swallowed catch around test-local asserting closure inside predicate and finally', () => {
      const predSrc = tsFixture(
        [
          "it('swallows closure in predicate', () => {",
          '  const check = () => expect(sut()).toBe(1);',
          '  const hit = [1].find(() => { try { check(); return true; } catch { return false; } });',
          '  expect(hit).toBe(1);',
          '});',
        ].join('\n')
      );
      expect(analyzeTsJsTestSource(predSrc, '.ts').findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');

      const finSrc = tsFixture(
        [
          "it('swallows closure in finally', () => {",
          '  const check = () => expect(sut()).toBe(1);',
          '  try { sut(); } finally { try { check(); } catch {} }',
          '});',
        ].join('\n')
      );
      expect(analyzeTsJsTestSource(finSrc, '.ts').findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');
    });

    it('R2-POB-01: flags Polyglot swallowed catch/except around assertion inside finally (Python, Java, C#)', () => {
      const pySrc = [
        'from app import run_sut',
        'def test_py_finally_assert():',
        '    try:',
        '        run_sut()',
        '    finally:',
        '        try:',
        '            assert run_sut() == 1',
        '        except Exception:',
        '            pass',
      ].join('\n');
      expect(analyzePolyglotTestSource(pySrc, 'python').findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');

      const javaSrc = [
        'import org.junit.jupiter.api.Test;',
        'public class T {',
        '    @Test',
        '    void finAssert() {',
        '        try { Sut.run(); } finally { try { assertEquals(1, Sut.run()); } catch (Exception e) {} }',
        '    }',
        '}',
      ].join('\n');
      expect(analyzePolyglotTestSource(javaSrc, 'java').findings.map((f) => f.code)).toContain('SWALLOWED_EXCEPTION');
    });

    it('R2-POB-02: folds module-scope literal constants and flags module-scope mock-only objects', () => {
      const constSrc = tsFixture(
        [
          'const X = 42;',
          "it('module const tautology', () => { sut(); expect(X).toBe(42); });",
        ].join('\n')
      );
      expect(analyzeTsJsTestSource(constSrc, '.ts').findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

      const mockObjSrc = [
        "import { expect, it, vi } from 'vitest';",
        'const svc = { run: vi.fn(() => 1) };',
        "it('module mock object only', () => { expect(svc.run()).toBe(1); });",
      ].join('\n');
      expect(analyzeTsJsTestSource(mockObjSrc, '.ts').findings.map((f) => f.code)).toContain('NO_SUT_COUPLING_TEST');
    });

    it('R2-POB-03: rejects non-combinator wrappers (Boolean, Promise.race) and dead-code promise consumption', () => {
      const boolWrap = tsFixture(
        "it('boolean wrap', () => { return Boolean(expect(sutAsync()).rejects.toThrow()); });"
      );
      expect(analyzeTsJsTestSource(boolWrap, '.ts').findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');

      const raceWrap = tsFixture(
        "it('race wrap', async () => { await Promise.race([Promise.resolve(), expect(sutAsync()).rejects.toThrow()]); });"
      );
      expect(analyzeTsJsTestSource(raceWrap, '.ts').findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');

      const deadConsume = tsFixture(
        "it('dead consume', async () => { const p = expect(sutAsync()).rejects.toThrow(); if (false) { return p; } });"
      );
      expect(analyzeTsJsTestSource(deadConsume, '.ts').findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');

      const validAll = tsFixture(
        "it('valid Promise.all', async () => { await Promise.all([expect(sutAsync()).resolves.toBe(1)]); });"
      );
      expect(analyzeTsJsTestSource(validAll, '.ts').findings).toEqual([]);
    });

    it('R2-POB-04: catches expect.soft/expect.poll tautologies and preserves constant folding past read-only stdlib calls', () => {
      const softTaut = tsFixture("it('soft taut', () => { sut(); expect.soft(1).toBe(1); });");
      expect(analyzeTsJsTestSource(softTaut, '.ts').findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

      const pollTaut = tsFixture(
        "it('poll taut', async () => { sut(); await expect.poll(() => 1).toBe(1); });"
      );
      expect(analyzeTsJsTestSource(pollTaut, '.ts').findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

      const consoleLogObj = tsFixture(
        "it('console.log does not mutate', () => { sut(); const cfg = { ok: true }; console.log(cfg); expect(cfg.ok).toBe(true); });"
      );
      expect(analyzeTsJsTestSource(consoleLogObj, '.ts').findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

      const boolArr = tsFixture(
        "it('Boolean does not mutate', () => { sut(); const arr = [1, 2]; Boolean(arr); expect(arr.length).toBe(2); });"
      );
      expect(analyzeTsJsTestSource(boolArr, '.ts').findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');
    });

    it('R2-POB-05: recognizes assigned const myTest = test.extend(...) as test runner root', () => {
      const src = [
        "import { test } from 'vitest';",
        'const myTest = test.extend({});',
        "myTest('empty extended', () => {});",
      ].join('\n');
      const res = analyzeTsJsTestSource(src, '.ts');
      expect(res.testsAnalyzed).toBe(1);
      expect(res.findings.map((f) => f.code)).toContain('TRIVIAL_EMPTY_TEST');
    });

    it('R2-POB-06: audits helper chains deeper than 8 and rejects dead [].forEach/[].map callbacks', () => {
      const deepChain = tsFixture(
        [
          'function h10() { expect(true).toBe(true); }',
          'function h9() { h10(); }',
          'function h8() { h9(); }',
          'function h7() { h8(); }',
          'function h6() { h7(); }',
          'function h5() { h6(); }',
          'function h4() { h5(); }',
          'function h3() { h4(); }',
          'function h2() { h3(); }',
          'function h1() { h2(); }',
          "it('depth 10 helper tautology', () => { sut(); h1(); });",
        ].join('\n')
      );
      expect(analyzeTsJsTestSource(deepChain, '.ts').findings.map((f) => f.code)).toContain('TAUTOLOGICAL_ASSERTION');

      const emptyForEach = tsFixture(
        "it('dead empty forEach', () => { sut(); [].forEach(() => { expect(1).toBe(2); }); });"
      );
      expect(analyzeTsJsTestSource(emptyForEach, '.ts').findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');

      const emptyMap = tsFixture(
        "it('dead empty map', () => { sut(); [].map(() => { expect(1).toBe(2); }); });"
      );
      expect(analyzeTsJsTestSource(emptyMap, '.ts').findings.map((f) => f.code)).toContain('ASSERTIONLESS_TEST');
    });

    it('R2-POB-07: folds polyglot string prefixes, prunes Go/Rust post-return dead code, and catches non-boolean short-circuit tautologies', () => {
      expect(
        analyzePolyglotTestSource('from app import sut\ndef test_r():\n    sut()\n    assert r"a" == "a"\n', 'python')
          .findings.map((f) => f.code)
      ).toContain('TAUTOLOGICAL_ASSERTION');
      expect(
        analyzePolyglotTestSource('from app import sut\ndef test_f():\n    sut()\n    assert f"a" == "a"\n', 'python')
          .findings.map((f) => f.code)
      ).toContain('TAUTOLOGICAL_ASSERTION');
      expect(
        analyzePolyglotTestSource('from app import sut\ndef test_b():\n    sut()\n    assert b"a" == b"a"\n', 'python')
          .findings.map((f) => f.code)
      ).toContain('TAUTOLOGICAL_ASSERTION');
      expect(
        analyzePolyglotTestSource(
          'using Xunit;\npublic class T {\n    [Fact]\n    public void At() {\n        Sut.Run();\n        Assert.Equal(@"a", "a");\n    }\n}\n',
          'csharp'
        ).findings.map((f) => f.code)
      ).toContain('TAUTOLOGICAL_ASSERTION');

      expect(
        analyzePolyglotTestSource(
          '#[test]\nfn post_ret() {\n    sut::run();\n    return;\n    assert_eq!(sut::run(), 1);\n}\n',
          'rust'
        ).findings.map((f) => f.code)
      ).toContain('ASSERTIONLESS_TEST');
      expect(
        analyzePolyglotTestSource(
          'package p\nimport "testing"\nfunc TestPostRet(t *testing.T) {\n    RunSut()\n    return\n    t.Fatal("unreachable")\n}\n',
          'go'
        ).findings.map((f) => f.code)
      ).toContain('ASSERTIONLESS_TEST');

      for (const expr of [
        'expect(sut() || 1).toBeTruthy();',
        "expect(sut() || 'x').toBeTruthy();",
        'expect(sut() && 0).toBeFalsy();',
        "expect(sut() && '').toBeFalsy();",
      ]) {
        const res = analyzeTsJsTestSource(tsFixture(`it('short circuit', () => { ${expr} });`), '.ts');
        expect(res.findings.map((f) => f.code), expr).toContain('TAUTOLOGICAL_ASSERTION');
      }
    });
  });
});
