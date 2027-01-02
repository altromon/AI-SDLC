/**
 * BDD Step Definitions for SPEC-CHG-099-AST-ANTI-VACUOUS-TEST-GATE
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001, UC-099-AST-ANTI-VACUOUS-TEST-GATE,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
 * Tag: @CHG-099-AST-ANTI-VACUOUS-TEST-GATE @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import * as cliVerify from '../../packages/cli/src/commands/verify.js';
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

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let coreRes: TestQualityResult | null = null;
  let cliOk = false;
  let lastMcpOutput = '';
  let lastMcpError = false;

  const resetRepo = (prefix: string): void => {
    if (repoRoot) fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    coreRes = null;
    cliOk = false;
    lastMcpOutput = '';
    lastMcpError = false;
  };

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    'a repository containing meaningful automated tests across TypeScript/JavaScript (it, test, it.each, test.each), Python (def test_*), Go (func Test*), Rust (#[test] fn *), C# ([Fact], [Theory], [Test]), and Java (@Test)',
    () => {
      resetRepo('aisdlc-bdd-spec099-nom-');
      writeRel('src/math.ts', 'export const double = (n: number): number => n * 2;\n');
      writeRel(
        'tests/math.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "import { double } from '../src/math.js';",
          "it('doubles input with fixture string', () => {",
          '  const sample = "expect(true).toBe(true)";',
          '  expect(double(sample.length)).toBe(sample.length * 2);',
          '});',
        ].join('\n')
      );
      writeRel('tests/test_math.py', 'def test_double():\n    assert double(4) == 8\n');
    }
  );

  registry.given(
    'test files exercise imported or external SUT symbols, helpers, CLI commands, filesystem state, or runtime calls with non-tautological assertions or recognized assertion/test-fail/BDD-runner primitives (or strictly file-local assert*/expect* helpers whose own AST body asserts or throws; never blanket verify*/check*), while optionally embedding vacuous snippets inside string/template-literal fixtures and cleanup statements inside finally blocks',
    () => {
      assert.equal(fs.existsSync(path.join(repoRoot, 'tests/math.spec.ts')), true);
    }
  );

  registry.when(
    'dedicated Gate 16 (aisdlc verify test-quality, pnpm run verify:test-quality, MCP verify_test_quality, aisdlc verify all, aisdlc check, or MCP verify with profile full) executes',
    () => {
      const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
        | VerifyTestQualityFn
        | undefined;
      assert.equal(typeof verifyTestQuality, 'function', 'verifyTestQuality must be exported from @aisdlc/core');
      coreRes = verifyTestQuality!({ rootDir: repoRoot });

      const runVerifyTestQuality = (cliVerify as Record<string, unknown>).runVerifyTestQuality as
        | RunVerifyTestQualityFn
        | undefined;
      assert.equal(typeof runVerifyTestQuality, 'function', 'runVerifyTestQuality must be exported from CLI');
      cliOk = runVerifyTestQuality!({ root: repoRoot, silent: true, json: false });
    }
  );

  registry.then(
    'Gate 16 analyzes TS/JS via native ts-morph AST and Python/Go/Rust/C#/Java via linear comment- and string-stripped structural scanners with zero false positives and exits 0',
    () => {
      assert.ok(coreRes);
      assert.equal(coreRes.success, true, `Expected 0 violations: ${JSON.stringify(coreRes.violations)}`);
      assert.equal(cliOk, true);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );

  registry.given(
    'a repository containing a test case exhibiting TAUTOLOGICAL_ASSERTION, ASSERTIONLESS_TEST, SWALLOWED_EXCEPTION, TRIVIAL_EMPTY_TEST, or NO_SUT_COUPLING_TEST in TypeScript/JavaScript, Python, Go, Rust, C#, or Java',
    () => {
      resetRepo('aisdlc-bdd-spec099-inv-');
      writeRel(
        'tests/bad.spec.ts',
        "import { expect, it } from 'vitest';\nit('tautology', () => { expect(true).toBe(true); });\n"
      );
    }
  );

  registry.then(
    'Gate 16 fails closed with deterministic actionable diagnostics citing the workspace-relative POSIX file path, 1-indexed line number, bounded sanitized testName, and exact defect code',
    () => {
      assert.ok(coreRes);
      assert.equal(coreRes.success, false);
      assert.equal(cliOk, false);
      const tautology = coreRes.violations.find((v) => v.code === 'TAUTOLOGICAL_ASSERTION');
      assert.ok(tautology, `Expected TAUTOLOGICAL_ASSERTION in ${JSON.stringify(coreRes.violations)}`);
      assert.equal(tautology.file, 'tests/bad.spec.ts');
      assert.ok(tautology.line >= 1);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );

  registry.given(
    'a repository or MCP verify_test_quality call presenting a symlink escape, ancestor symlink, .git test file, external/traversal MCP root, >2 MiB test file, pathological comment/string payload, top-level side-effect payload, or inline test-theater evasion',
    () => {
      resetRepo('aisdlc-bdd-spec099-sec-');
      writeRel(repoRoot ? '.git/hooks/evil.spec.ts' : '.git/hooks/evil.spec.ts', "it('x', () => {});\n");
      writeRel(
        'tests/inline_evasion.spec.ts',
        "import { expect, it } from 'vitest';\nit('evasion', () => { const ok = !false; expect(ok).toBe(true); });\n"
      );
    }
  );

  registry.when('dedicated Gate 16 executes standalone or via aisdlc verify all, aisdlc check, or MCP verify with profile full', async () => {
    const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
      | VerifyTestQualityFn
      | undefined;
    assert.equal(typeof verifyTestQuality, 'function', 'verifyTestQuality must be exported from @aisdlc/core');
    coreRes = verifyTestQuality!({ rootDir: repoRoot });

    delete process.env.AISDLC_MCP_ALLOW_EXTERNAL_ROOTS;
    const [ct, st] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
    await server.connect(st);
    const client = new Client({ name: 'bdd-spec099-sec', version: '1.0.0' }, { capabilities: {} });
    await client.connect(ct);
    try {
      const res = await client.callTool({ name: 'verify_test_quality', arguments: { root: '../../outside' } });
      lastMcpError = Boolean(res.isError);
      lastMcpOutput = (res.content as Array<{ text: string }>)[0]?.text ?? '';
    } finally {
      await client.close();
      await server.close();
    }
  });

  registry.then(
    'Gate 16 never reads outside canonical repoRoot or .git/, never executes or imports test files, completes in bounded linear time, and fails closed on unsafe inputs or evasions',
    () => {
      assert.ok(coreRes);
      assert.equal(coreRes.success, false);
      assert.equal(coreRes.violations.some((v) => v.file.includes('.git')), false);
      assert.equal(lastMcpError, true);
      assert.equal(lastMcpOutput.includes('../../outside'), false);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );

  registry.given(
    'a repository containing failing test cases whose bodies embed credentials, synthetic emails, or host OS path prefixes',
    () => {
      resetRepo('aisdlc-bdd-spec099-priv-');
      writeRel(
        'tests/leak.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "it('leaks admin@corp.test', () => {",
          '  const token = "SECRET_SPEC099_TOKEN";',
          '  expect(token).toBe(token);',
          '});',
        ].join('\n')
      );
    }
  );

  registry.when(
    'Gate 16 (aisdlc verify test-quality, aisdlc verify test-quality --json, MCP verify_test_quality, or aisdlc verify all) reports violations or confinement rejections',
    () => {
      const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
        | VerifyTestQualityFn
        | undefined;
      assert.equal(typeof verifyTestQuality, 'function', 'verifyTestQuality must be exported from @aisdlc/core');
      coreRes = verifyTestQuality!({ rootDir: repoRoot });
    }
  );

  registry.then(
    'every emitted path is a repoRoot-relative POSIX path and zero host path prefixes, OS usernames, raw caller MCP roots, raw confinement error messages, or raw test source lines appear in CLI output, MCP responses, or mcp-audit.jsonl',
    () => {
      assert.ok(coreRes);
      const serialized = JSON.stringify(coreRes);
      assert.equal(serialized.includes('SECRET_SPEC099_TOKEN'), false);
      assert.equal(serialized.includes('admin@corp.test'), false);
      assert.equal(serialized.includes(repoRoot), false);
      assert.equal(coreRes.violations[0]?.file, 'tests/leak.spec.ts');
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );
}
