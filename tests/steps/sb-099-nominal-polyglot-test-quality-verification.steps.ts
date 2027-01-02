/**
 * BDD Step Definitions for SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
 * Cites: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION, FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        UC-099-AST-ANTI-VACUOUS-TEST-GATE
 * Tag: @SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import * as cliVerify from '../../packages/cli/src/commands/verify.js';
import * as cliCheck from '../../packages/cli/src/commands/check.js';
import { Client } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { InMemoryTransport } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js';
import { createMcpServer } from '../../packages/mcp/src/server.js';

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
type AuditTestQualityGateFn = (rootDir: string) => { name: string; status: string };

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let coreRes: TestQualityResult | null = null;
  let cliOk = false;
  let checkStatus = '';
  let mcpIsError = true;
  let mcpParsed: TestQualityResult | null = null;

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    'a repository containing meaningful automated tests across any combination of the 6 supported language ecosystems: TypeScript/JavaScript (it, test, it.each, test.each), Python (def test_*), Go (func Test*), Rust (#[test] fn *), C# ([Fact], [Theory], [Test]), and Java (@Test)',
    () => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb099-nom-'));
      writeRel('src/calc.ts', 'export function add(a: number, b: number): number { return a + b; }\n');
      writeRel(
        'tests/calc.spec.ts',
        [
          "import * as fs from 'node:fs';",
          "import { describe, expect, it } from 'vitest';",
          "import { add } from '../src/calc.js';",
          'function assertSum(actual: number, expected: number): void {',
          '  expect(actual).toBe(expected);',
          '}',
          "describe('calc', () => {",
          "  it('adds two numbers via local asserting helper', () => {",
          '    assertSum(add(2, 3), 5);',
          '  });',
          "  it.each([[1, 2, 3], [4, 5, 9]])('adds %i + %i = %i', (a, b, expected) => {",
          '    expect(add(a, b)).toBe(expected);',
          '  });',
          "  it('cleans up inside finally block safely', () => {",
          '    const result = add(10, 5);',
          '    try {',
          '      expect(result).toBe(15);',
          '    } finally {',
          "      try { fs.existsSync('nonexistent'); } catch {}",
          '    }',
          '  });',
          '});',
        ].join('\n')
      );
      writeRel(
        'tests/test_calc.py',
        [
          'from src.calc import add',
          '',
          'def test_add_positive():',
          '    result = add(2, 3)',
          '    assert result == 5',
        ].join('\n')
      );
      writeRel(
        'tests/calc_test.go',
        [
          'package calc',
          'import "testing"',
          '',
          'func TestAdd(t *testing.T) {',
          '    got := Add(2, 3)',
          '    if got != 5 {',
          '        t.Fatalf("expected 5, got %d", got)',
          '    }',
          '}',
        ].join('\n')
      );
      writeRel(
        'tests/calc_test.rs',
        [
          '#[test]',
          'fn test_add() {',
          '    let got = calc::add(2, 3);',
          '    assert_eq!(got, 5);',
          '}',
        ].join('\n')
      );
      writeRel(
        'tests/CalcTests.cs',
        [
          'using Xunit;',
          'public class CalcTests {',
          '    [Fact]',
          '    public void AddsNumbers() {',
          '        var got = Calc.Add(2, 3);',
          '        Assert.Equal(5, got);',
          '    }',
          '}',
        ].join('\n')
      );
      writeRel(
        'tests/CalcTest.java',
        [
          'import org.junit.jupiter.api.Test;',
          'import static org.junit.jupiter.api.Assertions.assertEquals;',
          'public class CalcTest {',
          '    @Test',
          '    void addsNumbers() {',
          '        int got = Calc.add(2, 3);',
          '        assertEquals(5, got);',
          '    }',
          '}',
        ].join('\n')
      );
    }
  );

  registry.given(
    'every test case exercises imported or external SUT symbols, helpers, CLI commands, filesystem state, or runtime calls, includes at least one non-tautological assertion or recognized assertion/test-fail/BDD-runner primitive (expect, assert, assert.*, should, toThrow, t.Fatal/t.Error/t.Fail, pytest.raises, executeBddFeature, runBddScenario, expectError, fail, Assert.*, assert!/assert_eq!/assert_ne!, #[should_panic]) or strictly file-local assert*/expect* helper whose own AST body asserts or throws (never blanket verify*/check*), and never swallows exceptions in empty, comment-only, or no-op catch/except blocks (while optionally performing cleanup inside finally blocks)',
    () => {
      assert.equal(fs.existsSync(path.join(repoRoot, 'tests/calc.spec.ts')), true);
      assert.equal(fs.existsSync(path.join(repoRoot, 'tests/test_calc.py')), true);
    }
  );

  registry.given(
    'test files may embed vacuous-looking code snippets inside string literals, template literals, or comments as negative test fixtures without contaminating static analysis',
    () => {
      writeRel(
        'tests/fixture_strings.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "import { add } from '../src/calc.js';",
          "it('holds vacuous fixture snippets inside string and template literals', () => {",
          '  // expect(true).toBe(true) in comment',
          '  const fixture1 = "expect(true).toBe(true); try { x(); } catch {}";',
          '  const fixture2 = `it("empty", () => {}); assert True`;',
          '  expect(add(fixture1.length, fixture2.length)).toBeGreaterThan(10);',
          '});',
        ].join('\n')
      );
    }
  );

  registry.when(
    'dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, or MCP verify_test_quality, standalone or orchestrated via aisdlc verify all, aisdlc check, or MCP verify with profile full) is executed against the repository',
    async () => {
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

      const auditTestQualityGate = (cliCheck as Record<string, unknown>).auditTestQualityGate as
        | AuditTestQualityGateFn
        | undefined;
      assert.equal(
        typeof auditTestQualityGate,
        'function',
        'auditTestQualityGate must be exported from packages/cli/src/commands/check.ts'
      );
      checkStatus = auditTestQualityGate!(repoRoot).status;

      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-sb099-nom', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({ name: 'verify_test_quality', arguments: {} });
        mcpIsError = Boolean(res.isError);
        const text = (res.content as Array<{ text: string }>)[0]?.text ?? '{}';
        mcpParsed = JSON.parse(text) as TestQualityResult;
      } finally {
        await client.close();
        await server.close();
      }
    }
  );

  registry.then(
    'Gate 16 analyzes TypeScript/JavaScript test cases using native ts-morph AST and Python, Go, Rust, C#, and Java test functions/methods using deterministic comment- and string-stripped structural scanners without producing false positives on string/template-literal test fixtures or finally cleanup blocks',
    () => {
      assert.ok(coreRes, 'coreRes must be populated');
      assert.equal(coreRes.filesScanned, 7);
      assert.ok(coreRes.testsAnalyzed >= 9, `Expected >= 9 tests analyzed, got ${coreRes.testsAnalyzed}`);
      assert.equal(coreRes.success, true, `Unexpected violations: ${JSON.stringify(coreRes.violations)}`);
    }
  );

  registry.given(
    'Gate 16 reports 0 violations across all 5 defect classes (TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, NO_SUT_COUPLING_TEST), passes cleanly on AI-SDLC itself and examples/sentinel-core, and transitions LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE to TQV-VERIFIED',
    () => {
      assert.ok(coreRes);
      assert.equal(coreRes.violationsCount, 0);
      assert.equal(coreRes.violations.length, 0);
      assert.equal(cliOk, true);
      assert.equal(checkStatus, 'PASSED');
      assert.equal(mcpIsError, false);
      assert.ok(mcpParsed);
      assert.equal(mcpParsed.success, true);
      assert.equal(mcpParsed.violationsCount, 0);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );
}
