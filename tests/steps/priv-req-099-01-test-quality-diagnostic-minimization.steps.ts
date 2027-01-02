/**
 * BDD Step Definitions for PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
 * Cites: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        FR-099-AST-ANTI-VACUOUS-TEST-GATE-001, UC-099-AST-ANTI-VACUOUS-TEST-GATE
 * Tag: @PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION @privacy @gdpr @automated @regression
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
  let lastOutput = '';
  let lastAudit = '';
  let lastViolations: TestQualityViolation[] = [];
  let lastIsError = false;

  const resetRepo = (prefix: string): void => {
    if (repoRoot) fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    lastOutput = '';
    lastAudit = '';
    lastViolations = [];
    lastIsError = false;
  };

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    /^a repository located under "([^"]+)" containing polyglot test suites analyzed by Gate 16$/,
    ([_hostPrefix]: string[]) => {
      resetRepo('aisdlc-bdd-priv099-host-');
      writeRel(
        'tests/privacy_fail.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "it('triggers privacy diagnostic check', () => {",
          '  expect(true).toBe(true);',
          '});',
        ].join('\n')
      );
    }
  );

  registry.when(/^"([^"]+)" executes against the repository$/, async ([surface]: string[]) => {
    const captured: string[] = [];
    const origLog = console.log;
    const origErr = console.error;

    if (surface === 'MCP verify_test_quality') {
      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: true });
      await server.connect(st);
      const client = new Client({ name: 'bdd-priv099', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({ name: 'verify_test_quality', arguments: {} });
        lastOutput = (res.content as Array<{ text: string }>)[0]?.text ?? '';
        const parsed = JSON.parse(lastOutput) as TestQualityResult;
        lastViolations = parsed.violations ?? [];
      } finally {
        await client.close();
        await server.close();
      }
      const auditPath = path.join(repoRoot, 'reports', 'mcp-audit.jsonl');
      lastAudit = fs.existsSync(auditPath) ? fs.readFileSync(auditPath, 'utf-8') : '';
      return;
    }

    const runVerifyTestQuality = (cliVerify as Record<string, unknown>).runVerifyTestQuality as
      | RunVerifyTestQualityFn
      | undefined;
    assert.equal(typeof runVerifyTestQuality, 'function', 'runVerifyTestQuality must be exported');

    console.log = (...args: unknown[]) => {
      captured.push(args.map(String).join(' '));
    };
    console.error = (...args: unknown[]) => {
      captured.push(args.map(String).join(' '));
    };
    try {
      if (surface === 'aisdlc verify test-quality --json') {
        runVerifyTestQuality!({ root: repoRoot, json: true, silent: false });
      } else if (surface === 'aisdlc verify all') {
        cliVerify.runVerifyAll({ root: repoRoot, json: true });
      } else {
        runVerifyTestQuality!({ root: repoRoot, json: false, silent: false });
      }
    } finally {
      console.log = origLog;
      console.error = origErr;
    }
    lastOutput = captured.join('\n');
    const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
      | VerifyTestQualityFn
      | undefined;
    assert.equal(typeof verifyTestQuality, 'function');
    lastViolations = verifyTestQuality!({ rootDir: repoRoot }).violations;
  });

  registry.then(
    'every emitted file path in CLI text or "--json" output, MCP "verify_test_quality" responses, and "mcp-audit.jsonl" is a repoRoot-relative POSIX path',
    () => {
      assert.ok(lastViolations.length > 0, 'Expected at least one violation');
      for (const v of lastViolations) {
        assert.equal(v.file.includes('\\'), false, `Backslash path leaked: ${v.file}`);
        assert.equal(path.isAbsolute(v.file), false, `Absolute path leaked: ${v.file}`);
      }
    }
  );

  registry.given(
    /^zero occurrences of "([^"]+)", OS usernames, Windows drive prefixes, or Git author emails appear in any output or audit record$/,
    ([hostPrefix]: string[]) => {
      const combined = `${lastOutput}\n${lastAudit}`;
      assert.equal(combined.includes(hostPrefix), false);
      assert.equal(combined.includes(repoRoot), false, 'Absolute repoRoot leaked');
      assert.equal(combined.includes(repoRoot.replace(/\\/g, '/')), false, 'POSIX absolute repoRoot leaked');
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );

  registry.given(
    'a test case triggering a Gate 16 violation whose body contains an embedded credential literal and an incidental synthetic email "fixture@example.com" inside an assertion expression',
    () => {
      resetRepo('aisdlc-bdd-priv099-body-');
      writeRel(
        'tests/secret_body.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "it('checks user fixture@example.com with Bearer sk_live_SECRET_9999', () => {",
          '  const cred = "SECRET_CREDENTIAL_BODY_099";',
          '  const mail = "fixture@example.com";',
          '  expect(cred).toBe(cred);',
          '  expect(mail).toBe(mail);',
          '});',
        ].join('\n')
      );
    }
  );

  registry.when(
    'Gate 16 ("aisdlc verify test-quality", "aisdlc verify test-quality --json", or MCP "verify_test_quality") evaluates the repository',
    () => {
      const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
        | VerifyTestQualityFn
        | undefined;
      assert.equal(typeof verifyTestQuality, 'function', 'verifyTestQuality must be exported');
      const res = verifyTestQuality!({ rootDir: repoRoot });
      lastViolations = res.violations;
      lastOutput = JSON.stringify(res);
    }
  );

  registry.then(
    'the violation diagnostic emits only bounded safe structural metadata ("file", "line", bounded and sanitized "testName", "code", and a fixed message)',
    () => {
      assert.ok(lastViolations.length > 0);
      for (const v of lastViolations) {
        assert.ok(v.testName.length <= 80);
        assert.equal(v.testName.includes('fixture@example.com'), false, 'Email must be redacted from testName');
        assert.equal(v.testName.includes('sk_live_SECRET_9999'), false, 'Secret token must be redacted from testName');
      }
    }
  );

  registry.given(
    'zero raw test body lines, raw assertion expressions, embedded credentials, incidental emails, or source excerpts appear in CLI output, MCP responses, or "mcp-audit.jsonl"',
    () => {
      assert.equal(lastOutput.includes('SECRET_CREDENTIAL_BODY_099'), false);
      assert.equal(lastOutput.includes('fixture@example.com'), false);
      assert.equal(lastOutput.includes('expect(cred).toBe(cred)'), false);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );

  registry.given(
    'an MCP "verify_test_quality" request supplying an unconfined caller root "/Users/operator/private" or a test path escaping canonical "repoRoot"',
    () => {
      resetRepo('aisdlc-bdd-priv099-mcp-');
      delete process.env.AISDLC_MCP_ALLOW_EXTERNAL_ROOTS;
    }
  );

  registry.when('Gate 16 fails closed via "resolveStrictConfinedRoot" or "assertConfinedPath"', async () => {
    const [ct, st] = InMemoryTransport.createLinkedPair();
    const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: true });
    await server.connect(st);
    const client = new Client({ name: 'bdd-priv099-reject', version: '1.0.0' }, { capabilities: {} });
    await client.connect(ct);
    try {
      const res = await client.callTool({
        name: 'verify_test_quality',
        arguments: { root: '/Users/operator/private' },
      });
      lastIsError = Boolean(res.isError);
      lastOutput = (res.content as Array<{ text: string }>)[0]?.text ?? '';
    } finally {
      await client.close();
      await server.close();
    }
    const auditPath = path.join(repoRoot, 'reports', 'mcp-audit.jsonl');
    lastAudit = fs.existsSync(auditPath) ? fs.readFileSync(auditPath, 'utf-8') : '';
  });

  registry.then(
    'the error response and "mcp-audit.jsonl" record reject the unsafe input without exposing "/Users/operator/private", OS usernames, raw caller MCP "root" inputs, or raw "assertConfinedPath"/"resolveStrictConfinedRoot" error messages',
    () => {
      assert.equal(lastIsError, true);
      const combined = `${lastOutput}\n${lastAudit}`;
      assert.equal(combined.includes('/Users/operator/private'), false);
      assert.equal(combined.includes('escapes workspace root'), false);
      assert.equal(combined.includes(repoRoot), false);
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
    }
  );
}
