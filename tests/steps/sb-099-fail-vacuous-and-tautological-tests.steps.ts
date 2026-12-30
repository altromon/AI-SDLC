/**
 * BDD Step Definitions for SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
 * Cites: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS, FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        UC-099-AST-ANTI-VACUOUS-TEST-GATE
 * Tag: @SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import * as cliVerify from '../../packages/cli/src/commands/verify.js';

interface TestQualityViolation {
  code: string;
  file: string;
  line: number;
  testName: string;
  language: string;
  message: string;
}

interface TestQualityResult {
  success: boolean;
  filesScanned: number;
  testsAnalyzed: number;
  violationsCount: number;
  violations: TestQualityViolation[];
}

type VerifyTestQualityFn = (opts: { rootDir: string }) => TestQualityResult;
type RunVerifyTestQualityFn = (opts: { root: string; silent?: boolean; json?: boolean }) => boolean;

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let coreRes: TestQualityResult | null = null;
  let cliOk = true;

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    'a repository containing one or more test files across TypeScript/JavaScript, Python, Go, Rust, C#, or Java with at least one test case exhibiting one or more of the 5 vacuous test defect classes: (a) TAUTOLOGICAL_ASSERTION such as literal/constant tautologies (expect(true).toBe(true), expect(1).toBe(1), expect(true).toBeTruthy(), assert.ok(true), assert True, assert 1 == 1, Assert.True(true), assert!(true), assert_eq!(1, 1), assertEquals(1, 1), assert.True(t, true)), self-comparisons (expect(x).toBe(x), assert x == x), or TS/JS AST local immutable-literal constant-folded tautologies (const ok = true; expect(ok).toBe(true)); (b) ASSERTIONLESS_TEST with zero assertions and no recognized assertion/test-fail/BDD-runner primitive or file-local asserting assert*/expect* helper call (blanket verify*/check* calls are NOT recognized); (c) SWALLOWED_EXCEPTION via empty catch {}, comment-only catch, no-op/swallow catch, or Python except: pass inside a test body; (d) TRIVIAL_EMPTY_TEST with zero executable statements (() => {}, pass, ..., {}); or (e) NO_SUT_COUPLING_TEST whose assertions evaluate only local literals/constants without referencing any imported/external SUT symbol, helper, CLI, filesystem, or runtime call',
    () => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb099-fail-'));
      writeRel(
        'tests/vacuous.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "import { verifySecrets } from '../src/sut.js';",
          "it('tautology const folded', () => {",
          '  const ok = true;',
          '  expect(ok).toBe(true);',
          '});',
          "it('assertionless calling verify helper without asserting', () => {",
          '  verifySecrets({ rootDir: "." });',
          '});',
          "it('swallowed exception empty catch', () => {",
          '  try { verifySecrets({ rootDir: "." }); } catch {}',
          '  expect(verifySecrets({ rootDir: "." })).toBeDefined();',
          '});',
          "it('trivial empty test', () => {});",
          "it('no sut coupling', () => {",
          '  const a = 2;',
          '  const b = 3;',
          '  expect(a + b).toBe(5);',
          '});',
        ].join('\n')
      );
      writeRel(
        'tests/test_vacuous.py',
        [
          'def test_py_tautology():',
          '    assert True',
          '',
          'def test_py_swallow():',
          '    try:',
          '        run_sut()',
          '    except Exception:',
          '        pass',
          '    assert run_sut() is not None',
        ].join('\n')
      );
    }
  );

  registry.when(
    'dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, or MCP verify_test_quality, standalone or orchestrated via aisdlc verify all, aisdlc check, or MCP verify with profile full) is executed against the repository',
    () => {
      const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
        | VerifyTestQualityFn
        | undefined;
      assert.equal(
        typeof verifyTestQuality,
        'function',
        'verifyTestQuality must be exported from @aisdlc/core'
      );
      coreRes = verifyTestQuality!({ rootDir: repoRoot });

      const runVerifyTestQuality = (cliVerify as Record<string, unknown>).runVerifyTestQuality as
        | RunVerifyTestQualityFn
        | undefined;
      assert.equal(
        typeof runVerifyTestQuality,
        'function',
        'runVerifyTestQuality must be exported from packages/cli/src/commands/verify.ts'
      );
      cliOk = runVerifyTestQuality!({ root: repoRoot, silent: true, json: false });
    }
  );

  registry.then(
    'Gate 16 fails closed with deterministic actionable diagnostics reporting the offending file path, line number, test name, exact defect class (TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, or NO_SUT_COUPLING_TEST), and remediation guidance',
    () => {
      assert.ok(coreRes, 'coreRes must be populated');
      assert.equal(coreRes.success, false);
      assert.equal(cliOk, false);
      const codes = new Set(coreRes.violations.map((v) => v.code));
      assert.equal(codes.has('TAUTOLOGICAL_ASSERTION'), true, `Missing TAUTOLOGICAL_ASSERTION in ${[...codes]}`);
      assert.equal(codes.has('ASSERTIONLESS_TEST'), true, `Missing ASSERTIONLESS_TEST in ${[...codes]}`);
      assert.equal(codes.has('SWALLOWED_EXCEPTION'), true, `Missing SWALLOWED_EXCEPTION in ${[...codes]}`);
      assert.equal(codes.has('TRIVIAL_EMPTY_TEST'), true, `Missing TRIVIAL_EMPTY_TEST in ${[...codes]}`);
      assert.equal(codes.has('NO_SUT_COUPLING_TEST'), true, `Missing NO_SUT_COUPLING_TEST in ${[...codes]}`);
      for (const v of coreRes.violations) {
        assert.ok(v.file.length > 0 && !v.file.includes('\\'), `Expected POSIX relative path: ${v.file}`);
        assert.ok(v.line >= 1, `Expected 1-indexed line number, got ${v.line}`);
        assert.ok(v.testName.length > 0 && v.testName.length <= 80);
        assert.ok(v.message.length > 0);
      }
    }
  );

  registry.given(
    'LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE transitions to TQV-FAILED so vacuous, tautological, and theatre tests are strictly blocked before merge',
    () => {
      assert.ok(coreRes);
      assert.equal(coreRes.success, false);
      assert.ok(coreRes.violationsCount >= 5);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );
}
