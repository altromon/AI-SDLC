/**
 * BDD Step Definitions for SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
 * Cites: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        FR-099-AST-ANTI-VACUOUS-TEST-GATE-001, UC-099-AST-ANTI-VACUOUS-TEST-GATE
 * Tag: @SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE @security @mitigation @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import * as cliVerify from '../../packages/cli/src/commands/verify.js';
import * as cliCheck from '../../packages/cli/src/commands/check.js';
import * as mcpTools from '../../packages/mcp/src/tools/index.js';
import { Client } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { InMemoryTransport } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js';
import { createMcpServer } from '../../packages/mcp/src/server.js';

interface TestQualityResult {
  success: boolean;
  filesScanned: number;
  testsAnalyzed: number;
  violationsCount: number;
  violations: Array<{ code: string; file: string; line: number; testName: string; message: string }>;
}

type VerifyTestQualityFn = (opts: { rootDir: string }) => TestQualityResult;
type RunVerifyTestQualityFn = (opts: { root: string; silent?: boolean; json?: boolean }) => boolean;
type AuditTestQualityGateFn = (rootDir: string) => { name: string; status: string };

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let extDir = '';
  let activeSurface = '';
  let activeUnsafe = '';
  let activeResource = '';
  let activeEvasion = '';
  let lastFailed = false;
  let lastOutput = '';
  let elapsedMs = 0;
  let sideEffectMarker = '';

  const resetDirs = (prefix: string): void => {
    if (repoRoot) fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    if (extDir) fs.rmSync(extDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    extDir = fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}ext-`));
    lastFailed = false;
    lastOutput = '';
    elapsedMs = 0;
    sideEffectMarker = '';
  };

  const writeRel = (base: string, rel: string, content: string): string => {
    const full = path.join(base, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
    return full;
  };

  registry.given(
    /^a repository with a confined root containing an unsafe test path or MCP request "([^"]+)" in "([^"]+)"$/,
    ([unsafeInput, surface]: string[]) => {
      resetDirs('aisdlc-bdd-sec099-path-');
      activeUnsafe = unsafeInput;
      activeSurface = surface;

      const outsideFile = writeRel(
        extDir,
        'secret-outside.test.ts',
        "import { expect, it } from 'vitest'; it('outside', () => { expect(true).toBe(true); });\n"
      );

      if (surface === 'test-discovery.symlink') {
        fs.mkdirSync(path.join(repoRoot, 'tests'), { recursive: true });
        try {
          fs.symlinkSync(outsideFile, path.join(repoRoot, unsafeInput));
        } catch (err) {
          // On restricted Windows environments where file symlinks require elevation, create directory junction fallback
          assert.ok(err instanceof Error);
          fs.symlinkSync(extDir, path.join(repoRoot, 'tests', 'linked-fallback'), 'junction');
        }
      } else if (surface === 'test-discovery.ancestor-link') {
        fs.mkdirSync(path.join(repoRoot, 'tests'), { recursive: true });
        fs.symlinkSync(extDir, path.join(repoRoot, 'tests', 'linked-dir'), 'junction');
      } else if (surface === 'test-discovery.git-denylist') {
        writeRel(
          repoRoot,
          unsafeInput,
          "import { expect, it } from 'vitest'; it('git hook', () => { expect(true).toBe(true); });\n"
        );
      }
    }
  );

  registry.when('Gate 16 ("aisdlc verify test-quality" or MCP "verify_test_quality") executes', async () => {
    if (activeSurface === 'mcp.verify_test_quality.root') {
      delete process.env.AISDLC_MCP_ALLOW_EXTERNAL_ROOTS;
      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-sec099', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({
          name: 'verify_test_quality',
          arguments: { root: activeUnsafe },
        });
        lastFailed = Boolean(res.isError);
        lastOutput = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      } finally {
        await client.close();
        await server.close();
      }
      return;
    }

    const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
      | VerifyTestQualityFn
      | undefined;
    assert.equal(typeof verifyTestQuality, 'function', 'verifyTestQuality must be exported from @aisdlc/core');
    const res = verifyTestQuality!({ rootDir: repoRoot });
    if (activeSurface === 'test-discovery.git-denylist') {
      // .git/ must be skipped cleanly and never scanned
      lastFailed = res.filesScanned === 0;
    } else {
      lastFailed = !res.success && res.violations.some((v) => v.code === 'UNSAFE_TEST_PATH');
    }
    lastOutput = JSON.stringify(res);
  });

  registry.then('no file outside canonical "repoRoot" or inside ".git/" is read', () => {
    assert.equal(lastFailed, true, `Expected confinement enforcement for ${activeSurface} (${activeUnsafe})`);
    assert.equal(lastOutput.includes('secret-outside.test.ts'), false);
    assert.equal(lastOutput.includes('.git/hooks/fake.test.ts'), false);
  });

  registry.given(
    'unsafe MCP "root" parameters are rejected fail-closed by "resolveStrictConfinedRoot" even when "allowExternalRoots" is unset',
    () => {
      if (activeSurface === 'mcp.verify_test_quality.root') {
        assert.equal(lastFailed, true);
        assert.equal(lastOutput.includes(activeUnsafe), false, 'Raw unsafe MCP root must not be echoed');
      }
      fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      fs.rmSync(extDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      repoRoot = '';
      extDir = '';
    }
  );

  registry.given(
    /^a repository containing a crafted polyglot test file exercising "([^"]+)"$/,
    ([resourceVector]: string[]) => {
      resetDirs('aisdlc-bdd-sec099-res-');
      activeResource = resourceVector;
      if (resourceVector.includes('2 MiB')) {
        const bigPayload = `// ${'A'.repeat(2 * 1024 * 1024 + 256)}\n`;
        writeRel(repoRoot, 'tests/oversized.spec.ts', bigPayload);
      } else if (resourceVector.includes('pathological')) {
        const nested = `${'/* '.repeat(2000)}${' */'.repeat(2000)}\n${'"'.repeat(4000)}\n`;
        writeRel(repoRoot, 'tests/test_redos.py', `${'# '.repeat(5000)}\ndef test_ok():\n    assert get_val() == 1\n`);
        writeRel(repoRoot, 'tests/redos_test.go', `${nested}\npackage p\nimport "testing"\nfunc TestOk(t *testing.T) { if got() != 1 { t.Fatal("fail") } }\n`);
      } else {
        sideEffectMarker = path.join(repoRoot, 'pwned-side-effect.txt');
        writeRel(
          repoRoot,
          'tests/side_effect.spec.ts',
          [
            "import * as fs from 'node:fs';",
            "import { expect, it } from 'vitest';",
            `fs.writeFileSync(${JSON.stringify(sideEffectMarker)}, 'EXECUTED');`,
            "it('checks static', () => { expect(fs.existsSync('x')).toBe(false); });",
          ].join('\n')
        );
      }
    }
  );

  registry.when('Gate 16 ("aisdlc verify test-quality" or MCP "verify_test_quality") statically analyzes the repository', () => {
    const verifyTestQuality = (core as Record<string, unknown>).verifyTestQuality as
      | VerifyTestQualityFn
      | undefined;
    assert.equal(typeof verifyTestQuality, 'function', 'verifyTestQuality must be exported from @aisdlc/core');
    const t0 = Date.now();
    const res = verifyTestQuality!({ rootDir: repoRoot });
    elapsedMs = Date.now() - t0;
    lastFailed = !res.success;
    lastOutput = JSON.stringify(res);
  });

  registry.then('analysis completes in bounded linear time without executing or importing any test file', () => {
    assert.ok(elapsedMs < 5000, `Expected bounded linear time (<5000ms), got ${elapsedMs}ms`);
    if (sideEffectMarker) {
      assert.equal(fs.existsSync(sideEffectMarker), false, 'Static analysis must NEVER execute test files');
    }
  });

  registry.given('files exceeding the 2 MiB cap fail closed or are rejected safely without memory exhaustion', () => {
    if (activeResource.includes('2 MiB')) {
      assert.equal(lastFailed, true, 'Oversized >2 MiB test file must fail closed');
      assert.equal(lastOutput.includes('FILE_SIZE_LIMIT_EXCEEDED'), true);
    }
    fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    fs.rmSync(extDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    repoRoot = '';
    extDir = '';
  });

  registry.given(
    /^a repository containing a test case with evasion payload "([^"]+)"$/,
    ([evasionVector]: string[]) => {
      resetDirs('aisdlc-bdd-sec099-evasion-');
      activeEvasion = evasionVector;
      let body = 'const ok = true; expect(ok).toBe(true);';
      if (evasionVector.includes('self-comparison')) {
        body = 'const result = computeValue(); expect(result).toBe(result);';
      } else if (evasionVector.includes('empty catch')) {
        body = 'try { computeValue(); } catch {}\n  expect(computeValue()).toBeGreaterThan(0);';
      } else if (evasionVector.includes('dummy statement')) {
        body = 'const x = computeValue(); void x; expect(true).toBe(true);';
      }
      writeRel(
        repoRoot,
        'tests/evasion.spec.ts',
        [
          "import { expect, it } from 'vitest';",
          "import { computeValue } from '../src/sut.js';",
          `it('evasion case', () => { ${body} });`,
        ].join('\n')
      );
    }
  );

  registry.when(
    'Gate 16 executes via "aisdlc verify test-quality", "aisdlc verify all", "aisdlc check", or MCP "verify" with profile "full"',
    () => {
      const runVerifyTestQuality = (cliVerify as Record<string, unknown>).runVerifyTestQuality as
        | RunVerifyTestQualityFn
        | undefined;
      assert.equal(typeof runVerifyTestQuality, 'function', 'runVerifyTestQuality must be exported');
      const standaloneOk = runVerifyTestQuality!({ root: repoRoot, silent: true, json: false });

      const auditTestQualityGate = (cliCheck as Record<string, unknown>).auditTestQualityGate as
        | AuditTestQualityGateFn
        | undefined;
      assert.equal(typeof auditTestQualityGate, 'function', 'auditTestQualityGate must be exported');
      const checkGate = auditTestQualityGate!(repoRoot);

      const extendedGates = mcpTools.runExtendedGates(repoRoot);
      const tqGate = extendedGates.find((g) => g.name === 'test-quality');
      assert.ok(tqGate, 'runExtendedGates must include test-quality gate');

      lastFailed = !standaloneOk && checkGate.status === 'FAILED' && !tqGate.success;
    }
  );

  registry.then('verification fails closed and transitions "LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE" to "TQV-FAILED"', () => {
    assert.equal(lastFailed, true, `Evasion payload '${activeEvasion}' must fail closed across all runners`);
    fs.rmSync(repoRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    fs.rmSync(extDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    repoRoot = '';
    extDir = '';
  });
}
