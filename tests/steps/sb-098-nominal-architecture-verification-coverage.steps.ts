/**
 * BDD Step Definitions for SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
 * Cites: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE, FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
 * Tag: @SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE @automated
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry, contentDigestFile, verifyArtifactsSchemas } from '../../packages/core/src/index.js';
import * as cliVerify from '../../packages/cli/src/commands/verify.js';
import { Client } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/client/index.js';
import { InMemoryTransport } from '../../packages/mcp/node_modules/@modelcontextprotocol/sdk/dist/esm/inMemory.js';
import { createMcpServer } from '../../packages/mcp/src/server.js';

type ArchVerifyFn = (opts: { rootDir: string }) => {
  success: boolean;
  evaluatedArtifacts: number;
  compliantArtifacts: number;
  failedArtifacts: number;
  violations: Array<{ code: string; artifactId: string; file: string; message: string }>;
};

function initGitRepo(dir: string): string {
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'qa@example.test'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'QA'], { cwd: dir });
  execFileSync('git', ['add', '.'], { cwd: dir });
  execFileSync('git', ['commit', '-q', '-m', 'seed'], { cwd: dir });
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf-8' }).trim();
}

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let schemaRes: ReturnType<typeof verifyArtifactsSchemas> | null = null;
  let archRes: ReturnType<ArchVerifyFn> | null = null;
  let mcpResText = '';
  let mcpIsError = true;
  let cliGate15Ok = false;

  const writeRel = (rel: string, content: string): string => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
    return full;
  };

  registry.given(
    'a repository containing instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ across minimal (ARCH-INTRO, CMP, ADR with canonical type architecture-decision-record) and/or full arc42 sections registered in TYPE_TO_SCHEMA_MAP',
    () => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb098-nom-'));
      writeRel(
        'architecture/01_introduction_and_goals.md',
        [
          '---',
          'id: ARCH-INTRO-NOM',
          'type: architecture-introduction',
          'title: Nominal Introduction and Goals',
          'status: approved',
          'version: 1.0.0',
          'arc42-section: 1',
          'naf-perspective: Enterprise & Capability',
          'cites-product-actors: [ACT-HUMAN-ENGINEER]',
          'cites-quality-goals: [QR-001]',
          'cites-journeys: [JRN-001]',
          'verification:',
          '  - id: VER-INTRO-001',
          '    kind: non-executable',
          '    rule: Reviewed by architecture board.',
          '    rationale: Narrative enterprise vision section without runtime code.',
          '---',
          '# Introduction',
        ].join('\n')
      );
      writeRel(
        'docs/architecture/12_glossary.md',
        [
          '---',
          'id: ARCH-GLOSS-NOM',
          'type: architecture-glossary',
          'title: Nominal Architecture Glossary',
          'status: approved',
          'version: 1.0.0',
          'arc42-section: 12',
          'naf-perspective: Architecture Vocabulary',
          'verification:',
          '  - id: VER-GLOSS-001',
          '    kind: non-executable',
          '    rule: Glossary terms align with domain dictionary.',
          '    rationale: Documentation-only glossary section.',
          '---',
          '# Glossary',
        ].join('\n')
      );
      writeRel(
        'specs/architecture/ADR-0981-NOMINAL.md',
        [
          '---',
          'id: ADR-0981-NOMINAL',
          'type: architecture-decision-record',
          'title: Nominal Architecture Decision',
          'status: accepted',
          'version: 1.0.0',
          'deciders:',
          '  - agent-system-architect',
          'decision-date: "2026-12-30"',
          'affects-components:',
          '  - CMP-NOM-CORE',
          'verification:',
          '  - id: VER-ADR-001',
          '    kind: contract-test',
          '    rule: ADR invariant verified by automated test.',
          '    verified-by-tests:',
          '      - tests/arch-nominal.spec.ts',
          '---',
          '# ADR-0981',
        ].join('\n')
      );
    }
  );

  registry.given(
    'every instantiated architecture artifact declares a required non-empty verification[] contract (minItems 1), where executable entries (kind in fitness-function, contract-test, e2e, bdd, infra-test, performance) link deterministically to automated .feature tags or test files and carry active passing evidence in reports/verification-evidence.json (via closed evidenceTargetId / evidenceCitationRecord using unanchored file-level citations or matching check-specific anchor citations), and non-runtime sections satisfy verification[] via kind non-executable entries with a non-empty rationale',
    () => {
      writeRel(
        'tests/arch-nominal.spec.ts',
        '// Cites: ADR-0981-NOMINAL, VER-ADR-001, CMP-NOM-CORE, VER-CMP-001\nexport const ok = true;\n'
      );
    }
  );

  registry.given(
    'every executable CMP (implementation-type in service, dll, function) declares required architecture-boundaries—and any composite CMP optionally declaring architecture-boundaries conforms—such that all declared source-paths match at least one source file in code-graph and resolved imports satisfy allowed-dependencies (including empty allowed-dependencies) with zero forbidden-dependencies violations',
    () => {
      writeRel('src/core/domain.ts', 'export const domainValue = 42;\n');
      writeRel(
        'specs/architecture/CMP-NOM-CORE.md',
        [
          '---',
          'id: CMP-NOM-CORE',
          'type: component',
          'title: Nominal Core Component',
          'status: accepted',
          'version: 1.0.0',
          'level: 2',
          'implementation-type: dll',
          'implements-use-cases: [UC-098-ARCHITECTURE-VERIFICATION-COVERAGE]',
          'hosted-in-enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: VER-CMP-001',
          '    kind: fitness-function',
          '    rule: Core component has zero external workspace imports.',
          '    verified-by-tests:',
          '      - tests/arch-nominal.spec.ts',
          'architecture-boundaries:',
          '  source-paths:',
          '    - src/core/**/*.ts',
          '  allowed-dependencies: []',
          '  forbidden-dependencies:',
          '    - src/infra/**',
          '---',
          '# CMP-NOM-CORE',
        ].join('\n')
      );
      const rev = initGitRepo(repoRoot);
      const adrDigest = contentDigestFile(path.join(repoRoot, 'specs/architecture/ADR-0981-NOMINAL.md'));
      const cmpDigest = contentDigestFile(path.join(repoRoot, 'specs/architecture/CMP-NOM-CORE.md'));
      writeRel(
        'reports/verification-evidence.json',
        JSON.stringify(
          {
            format: 'pdac-verification-evidence/v1alpha1',
            provider: 'vitest-bdd',
            'run-id': 'bdd-sb098-nominal',
            revision: rev,
            results: [
              {
                'test-id': 'EV-ARCH-NOM-1',
                level: 'component',
                outcome: 'passed',
                citations: [
                  { id: 'ADR-0981-NOMINAL', digest: adrDigest, anchor: 'VER-ADR-001' },
                  { id: 'CMP-NOM-CORE', digest: cmpDigest },
                ],
              },
            ],
          },
          null,
          2
        )
      );
    }
  );

  registry.when(
    'Gate 8 (aisdlc verify schemas) and dedicated Gate 15 (aisdlc verify architecture / MCP verify_architecture, standalone or orchestrated inside aisdlc verify all) are executed against the repository',
    async () => {
      schemaRes = verifyArtifactsSchemas({ rootDir: repoRoot });
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      archRes = verifyArch!({ rootDir: repoRoot });

      const runVerifyArch = (cliVerify as Record<string, unknown>).runVerifyArchitecture as
        | ((opts: { root: string; silent?: boolean; json?: boolean }) => boolean)
        | undefined;
      assert.equal(typeof runVerifyArch, 'function', 'runVerifyArchitecture must be exported from CLI verify.ts');
      cliGate15Ok = runVerifyArch!({ root: repoRoot, silent: true, json: false });

      const [ct, st] = InMemoryTransport.createLinkedPair();
      const server = createMcpServer({ rootDir: repoRoot, enableAuditLog: false });
      await server.connect(st);
      const client = new Client({ name: 'bdd-sb098-nom', version: '1.0.0' }, { capabilities: {} });
      await client.connect(ct);
      try {
        const res = await client.callTool({ name: 'verify_architecture', arguments: {} });
        mcpIsError = Boolean(res.isError);
        mcpResText = (res.content as Array<{ text: string }>)[0]?.text ?? '';
      } finally {
        await client.close();
        await server.close();
      }
    }
  );

  registry.then(
    'Gate 8 strictly validates every instantiated minimal and full arc42 document against all 13 closed JSON Schemas in schemas/architecture/ with required verification[] and required executable CMP architecture-boundaries and zero legacy exemptions',
    () => {
      assert.ok(schemaRes);
      assert.equal(schemaRes.success, true, `Gate 8 failed: ${JSON.stringify(schemaRes.violations)}`);
      assert.ok(schemaRes.validCount >= 4, 'Expected all 4 minimal+full architecture docs validated');
    }
  );

  registry.given(
    'Gate 15 dynamically audits only instantiated architecture documents without duplicating execution inside Gate 2 (traceability) or Gate 4 (testing), confirming deterministic test linkage and exact anchored/unanchored passing evidence in reports/verification-evidence.json for all executable verification[] entries while accepting non-executable entries carrying a non-empty rationale',
    () => {
      assert.ok(archRes);
      assert.equal(archRes.success, true, `Gate 15 failed: ${JSON.stringify(archRes.violations)}`);
      assert.equal(archRes.evaluatedArtifacts, 4);
      assert.equal(archRes.compliantArtifacts, 4);
      assert.equal(cliGate15Ok, true);
      assert.equal(mcpIsError, false);
      const parsed = JSON.parse(mcpResText) as { success: boolean };
      assert.equal(parsed.success, true);
    }
  );

  registry.given(
    'Gate 15 confirms via code-graph that every required executable CMP boundary (and any declared composite CMP boundary) resolves non-empty source-paths with zero forbidden or out-of-policy dependency imports, transitioning LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE to AVC-VERIFIED',
    () => {
      assert.ok(archRes);
      assert.equal(archRes.failedArtifacts, 0);
      assert.equal(archRes.violations.length, 0);
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );
}
