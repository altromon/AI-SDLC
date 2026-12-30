/**
 * BDD Step Definitions for PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
 * Cites: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001, ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
 * Tag: @PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @privacy @gdpr @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry, verifyArtifactsSchemas } from '../../packages/core/src/index.js';
import { Client } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { InMemoryTransport } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js';
import { createMcpServer } from '../../packages/mcp/src/server.js';

type ArchVerifyFn = (opts: { rootDir: string }) => {
  success: boolean;
  violations: Array<{ code: string; file: string; message: string }>;
};

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let lastPayload = '';
  let activeHostPrefix = '';

  const resetRepo = (prefix: string): void => {
    if (repoRoot) fs.rmSync(repoRoot, { recursive: true, force: true });
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  };

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    /^a repository located under "([^"]+)" containing breaking v7 minimal and full arc42 artifacts across all 13 closed schemas with required verification\[\] entries and required executable CMP architecture-boundaries$/,
    ([hostPrefix]: string[]) => {
      resetRepo('aisdlc-bdd-priv098-nom-');
      activeHostPrefix = hostPrefix;
      writeRel(
        'architecture/01_introduction_and_goals.md',
        [
          '---',
          'id: ARCH-INTRO-PRIV',
          'type: architecture-introduction',
          'title: Privacy Minimized Intro',
          'status: approved',
          'version: 1.0.0',
          'arc42-section: 1',
          'naf-perspective: Enterprise Vision',
          'verification:',
          '  - id: VER-PRIV-1',
          '    kind: non-executable',
          '    rule: Privacy review',
          '    rationale: PRIVATE_RATIONALE_TOKEN_DO_NOT_ECHO',
          '---',
          '# Intro',
        ].join('\n')
      );
    }
  );

  registry.when(/^"([^"]+)" executes against the repository$/, async ([surface]: string[]) => {
    if (surface === 'MCP verify_architecture') {
      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-priv098', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({ name: 'verify_architecture', arguments: {} });
        lastPayload = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      } finally {
        await client.close();
        await server.close();
      }
      return;
    }
    const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
    assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
    const sRes = verifyArtifactsSchemas({ rootDir: repoRoot });
    const aRes = verifyArch!({ rootDir: repoRoot });
    lastPayload = JSON.stringify({ surface, schema: sRes, arch: aRes });
  });

  registry.then(
    'every emitted path in CLI diagnostics, MCP "verify_architecture" responses, and "reports/verification-evidence.json" (conforming to closed B6-R2 "evidenceTargetId" and "evidenceCitationRecord" with "additionalProperties: false") is a repoRoot-relative POSIX path',
    () => {
      assert.equal(lastPayload.includes(repoRoot), false, 'Absolute host repoRoot must never appear in output');
      assert.equal(lastPayload.includes(repoRoot.replace(/\\/g, '/')), false, 'POSIX host repoRoot must never appear');
    }
  );

  registry.given(
    /^zero occurrences of "([^"]+)", OS usernames, Git author emails, raw "rationale" prose, or environment secrets appear in the outputs$/,
    ([hostPrefix]: string[]) => {
      assert.equal(lastPayload.includes(hostPrefix), false, `Host prefix ${activeHostPrefix} must not leak`);
      assert.equal(lastPayload.includes('PRIVATE_RATIONALE_TOKEN_DO_NOT_ECHO'), false, 'Raw rationale must not leak');
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );

  registry.given(
    'an executable "CMP-*" artifact whose source file contains an incidental email "dev@example.com" and secret literal alongside a forbidden import',
    () => {
      resetRepo('aisdlc-bdd-priv098-bnd-');
      writeRel('src/infra/secret.ts', 'export const k = 1;\n');
      writeRel(
        'src/domain/worker.ts',
        "import { k } from '../infra/secret.js';\n// contact dev@example.com token=SECRET_LITERAL_999\nexport const out = k;\n"
      );
      writeRel(
        'specs/architecture/CMP-PRIV-BND.md',
        [
          '---',
          'id: CMP-PRIV-BND',
          'type: component',
          'title: Privacy Boundary Component',
          'status: approved',
          'version: 1.0.0',
          'level: 2',
          'implementation-type: dll',
          'enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: VER-PB-1',
          '    kind: non-executable',
          '    rule: Check boundaries',
          '    rationale: RAW_RATIONALE_SECRET_TOKEN',
          'architecture-boundaries:',
          '  source-paths: [src/domain/**/*.ts]',
          '  forbidden-dependencies: [src/infra/**]',
          '---',
          '# CMP-PRIV-BND',
        ].join('\n')
      );
    }
  );

  registry.given(
    'an instantiated arc42 artifact triggering a breaking v7 schema error, malformed YAML frontmatter, or invalid "verification[].rationale" containing an incidental identifier or secret token',
    () => {
      writeRel(
        'specs/architecture/ADR-0988-MALFORMED.md',
        '---\nid: ADR-0988-MALFORMED\nsecret_line: [unclosed_SECRET_YAML_SNIPPET_TOKEN\n---\n# Bad YAML\n'
      );
    }
  );

  registry.when(
    'Gate 8 ("aisdlc verify schemas") and dedicated Gate 15 ("aisdlc verify architecture" and MCP "verify_architecture", standalone or via "aisdlc verify all") evaluate the repository',
    () => {
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      const sRes = verifyArtifactsSchemas({ rootDir: repoRoot });
      const aRes = verifyArch!({ rootDir: repoRoot });
      lastPayload = JSON.stringify({ schema: sRes, arch: aRes });
    }
  );

  registry.then(
    'CLI diagnostics and MCP "verify_architecture" responses report only bounded structural metadata (offending artifact ID, verification entry or boundary rule kind, JSON Pointer, deterministic violation code, and workspace-relative POSIX paths)',
    () => {
      assert.ok(lastPayload.includes('CMP-PRIV-BND'));
      assert.ok(lastPayload.includes('FORBIDDEN_DEPENDENCY_IMPORT') || lastPayload.includes('INVALID_FRONTMATTER'));
    }
  );

  registry.given(
    'zero arbitrary source-file contents, incidental emails, secrets, raw "js-yaml" "mark.snippet" excerpts, or raw "rationale" strings are echoed into CLI output, MCP "verify_architecture" responses, or "reports/verification-evidence.json"',
    () => {
      for (const forbidden of [
        'dev@example.com',
        'SECRET_LITERAL_999',
        'SECRET_YAML_SNIPPET_TOKEN',
        'RAW_RATIONALE_SECRET_TOKEN',
      ]) {
        assert.equal(lastPayload.includes(forbidden), false, `Sensitive token '${forbidden}' must not leak`);
      }
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );

  registry.given(
    'an arc42 artifact referencing an out-of-workspace path or symlink resolving under "/Users/operator/private" or an MCP "verify_architecture" request targeting an unconfined host root under "/Users/operator/private"',
    () => {
      resetRepo('aisdlc-bdd-priv098-esc-');
    }
  );

  registry.when(
    'Gate 8 ("aisdlc verify schemas"), dedicated Gate 15 ("aisdlc verify architecture" or MCP "verify_architecture"), or "aisdlc verify all" fails closed',
    async () => {
      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-priv098-esc', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({
          name: 'verify_architecture',
          arguments: { root: '/Users/operator/private' },
        });
        assert.equal(res.isError, true, 'MCP verify_architecture must fail closed on unconfined root');
        lastPayload = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      } finally {
        await client.close();
        await server.close();
      }
    }
  );

  registry.then(
    'the failure diagnostic and MCP error response reject the unsafe reference without exposing "/Users/operator/private", OS usernames, raw "assertConfinedPath" "err.message", or host environment metadata',
    () => {
      assert.equal(lastPayload.includes('/Users/operator/private'), false, 'Raw external path must not be echoed');
      assert.equal(lastPayload.includes('escapes workspace root'), false, 'Raw assertWithinRoot err.message must not leak');
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );
}
