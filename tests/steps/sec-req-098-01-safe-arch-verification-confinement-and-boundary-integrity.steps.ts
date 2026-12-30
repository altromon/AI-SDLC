/**
 * BDD Step Definitions for SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
 * Cites: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001, ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
 * Tag: @SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY @security @mitigation @automated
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
  violations: Array<{ code: string; message: string; file: string }>;
};

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let activeField = '';
  let activeUnsafe = '';
  let activeHardening = '';
  let activeBypass = '';
  let lastFailed = false;
  let lastOutput = '';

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
    /^a repository with a confined root containing an arc42 artifact or MCP request declaring unsafe path or glob "([^"]+)" in "([^"]+)"$/,
    ([unsafeVal, field]: string[]) => {
      resetRepo('aisdlc-bdd-sec098-path-');
      activeUnsafe = unsafeVal;
      activeField = field;
      if (field === 'verification[].verified-by-tests') {
        writeRel(
          'specs/architecture/ADR-0985-UNSAFE.md',
          [
            '---',
            'id: ADR-0985-UNSAFE',
            'type: architecture-decision-record',
            'title: Unsafe Path Ref',
            'status: accepted',
            'version: 1.0.0',
            'deciders: [architect]',
            'decision-date: "2026-12-30"',
            'affects-components: [CMP-A]',
            'verification:',
            '  - id: VER-UNSAFE-1',
            '    kind: contract-test',
            '    rule: Unsafe path test',
            `    verified-by-tests: ["${unsafeVal}"]`,
            '---',
            '# Unsafe',
          ].join('\n')
        );
      } else if (field === 'architecture-boundaries.source-paths') {
        writeRel(
          'specs/architecture/CMP-UNSAFE-GLOB.md',
          [
            '---',
            'id: CMP-UNSAFE-GLOB',
            'type: component',
            'title: Unsafe Glob',
            'status: approved',
            'version: 1.0.0',
            'level: 2',
            'implementation-type: dll',
            'enclave: SEC-ENC-DMZ',
            'verification:',
            '  - id: VER-G-1',
            '    kind: non-executable',
            '    rule: Unsafe glob',
            '    rationale: Testing confinement',
            'architecture-boundaries:',
            `  source-paths: ["${unsafeVal}"]`,
            '---',
            '# Unsafe Glob',
          ].join('\n')
        );
      }
    }
  );

  registry.when(
    'Gate 8 ("aisdlc verify schemas") or Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") executes',
    async () => {
      if (activeField === 'mcp.verify_architecture.root') {
        const [ct, st] = InMemoryTransport.createLinkedPair();
        const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
        await server.connect(st);
        const client = new Client({ name: 'bdd-sec098', version: '1.0.0' }, { capabilities: {} });
        await client.connect(ct);
        try {
          const res = await client.callTool({ name: 'verify_architecture', arguments: { root: activeUnsafe } });
          lastFailed = Boolean(res.isError);
          lastOutput = (res.content as Array<{ text: string }>)[0]?.text ?? '';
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
      lastFailed = !sRes.success || !aRes.success;
      lastOutput = JSON.stringify({ schema: sRes.violations, arch: aRes.violations });
    }
  );

  registry.then(
    'the gate rejects the unsafe input fail-closed and transitions "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" to "AVC-FAILED"',
    () => {
      assert.equal(lastFailed, true, `Expected fail-closed rejection for ${activeField}=${activeUnsafe}`);
    }
  );

  registry.given(
    'no file outside the repository root or inside ".git/" is read and no raw untrusted caller path is echoed in diagnostics',
    () => {
      if (activeField === 'mcp.verify_architecture.root') {
        assert.equal(lastOutput.includes(activeUnsafe), false, 'Raw untrusted MCP root must not be echoed');
      }
      assert.equal(lastOutput.includes(repoRoot), false, 'Absolute host repoRoot must not leak');
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );

  registry.given(
    /^a repository with a "CMP-\*" artifact exercising boundary-engine hardening case "([^"]+)"$/,
    ([hardeningCase]: string[]) => {
      resetRepo('aisdlc-bdd-sec098-hard-');
      activeHardening = hardeningCase;
      writeRel('src/infra/secret.ts', 'export const s = 1;\n');
      writeRel('src/app/main.ts', "import { s } from '../infra/secret.js';\nexport const x = s;\n");
      let sourceGlob = 'src/app/**/*.ts';
      if (hardeningCase.includes('**/**')) sourceGlob = '**/**/**/**/**/**/a*a*a*a*a*a*b.ts';
      else if (hardeningCase.includes('{a,b}')) sourceGlob = 'packages/{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}/**/*.ts';
      else if (hardeningCase.includes('a*b*c*d*e*f*g*h')) sourceGlob = 'src/a*b*c*d*e*f*g*h.ts';
      else if (hardeningCase.includes('stale')) {
        writeRel('.aisdlc/cache/code-graph.json', JSON.stringify({ version: '1.0', nodes: {}, edges: [] }));
      }
      writeRel(
        'specs/architecture/CMP-HARDEN.md',
        [
          '---',
          'id: CMP-HARDEN',
          'type: component',
          'title: Hardening Component',
          'status: approved',
          'version: 1.0.0',
          'level: 2',
          'implementation-type: dll',
          'enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: VER-HARD-1',
          '    kind: non-executable',
          '    rule: Boundary hardening check',
          '    rationale: Testing fresh-disk and ReDoS bounds',
          'architecture-boundaries:',
          `  source-paths: ["${sourceGlob}"]`,
          '  forbidden-dependencies: ["src/infra/**"]',
          '---',
          '# Hardening',
        ].join('\n')
      );
    }
  );

  registry.when(
    'Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") evaluates component boundaries via fresh-disk code-graph',
    () => {
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      const t0 = Date.now();
      const res = verifyArch!({ rootDir: repoRoot });
      assert.ok(Date.now() - t0 < 5000, `Hardening case '${activeHardening}' must finish in bounded linear time`);
      lastFailed = !res.success;
    }
  );

  registry.then(
    'the boundary check enforces fresh-disk bounded linear evaluation and fails closed on unsafe globs, forbidden imports hidden from stale cache, or MAX_INDEX_FILES truncation',
    () => {
      assert.equal(lastFailed, true, `Hardening case '${activeHardening}' must fail closed`);
    }
  );

  registry.given('"LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"', () => {
    assert.equal(lastFailed, true);
    fs.rmSync(repoRoot, { recursive: true, force: true });
    repoRoot = '';
  });

  registry.given(
    /^an instantiated arc42 artifact or evidence report exhibiting gate-bypass payload "([^"]+)"$/,
    ([bypassVector]: string[]) => {
      resetRepo('aisdlc-bdd-sec098-bypass-');
      activeField = 'bypass';
      activeBypass = bypassVector;
      if (bypassVector.includes('__proto__')) {
        writeRel(
          'specs/architecture/CMP-PROTO.md',
          '---\nid: CMP-PROTO\ntype: component\ntitle: Proto\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-P-1\n    kind: non-executable\n    rule: Proto\n    rationale: Ok\narchitecture-boundaries:\n  __proto__:\n    polluted: true\n  source-paths: [src/**/*.ts]\n---\n# Proto\n'
        );
      } else if (bypassVector.includes('anchor')) {
        writeRel(
          'specs/architecture/ADR-0986-ANCHOR.md',
          '---\nid: ADR-0986-ANCHOR\ntype: architecture-decision-record\ntitle: Anchor\nstatus: accepted\nversion: 1.0.0\ndeciders: [a]\ndecision-date: "2026-12-30"\naffects-components: [CMP-A]\nverification: &v\n  - id: VER-A-1\n    kind: non-executable\n    rule: Anchor\n    rationale: *v\n---\n# Anchor\n'
        );
      } else {
        writeRel(
          'specs/architecture/ADR-0987-BYPASS.md',
          '---\nid: ADR-0987-BYPASS\ntype: adr\ntitle: Legacy Bypass\nstatus: accepted\nversion: 1.0.0\ndeciders: [a]\ndecision-date: "2026-12-30"\naffects-components: [CMP-A]\n---\n# Bypass\n'
        );
      }
    }
  );

  registry.then('the verifier rejects the bypass fail-closed with a non-zero exit code', () => {
    assert.equal(lastFailed, true, `Bypass vector '${activeBypass}' must be rejected fail-closed`);
  });

  registry.given('"Object.prototype" remains unmodified and "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"', () => {
    assert.equal(({} as Record<string, unknown>).polluted, undefined, 'Object.prototype must remain clean');
    fs.rmSync(repoRoot, { recursive: true, force: true });
    repoRoot = '';
  });
}
