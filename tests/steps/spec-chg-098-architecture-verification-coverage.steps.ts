/**
 * BDD Step Definitions for SPEC-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
 * Tag: @CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @automated
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as core from '../../packages/core/src/index.js';
import { BddStepRegistry, contentDigestFile, verifyArtifactsSchemas } from '../../packages/core/src/index.js';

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
    'a repository with instantiated minimal and/or full arc42 documents under architecture/, docs/architecture/, or specs/architecture/',
    () => {
      resetRepo('aisdlc-bdd-spec098-nom-');
      writeRel(
        'architecture/01_introduction_and_goals.md',
        [
          '---',
          'id: ARCH-INTRO-SPEC',
          'type: architecture-introduction',
          'title: Spec Intro',
          'status: approved',
          'version: 1.0.0',
          'arc42-section: 1',
          'naf-perspective: Enterprise & Capability',
          'cites-product-actors: [ACT-HUMAN-ENGINEER]',
          'cites-quality-goals: [QR-001]',
          'cites-journeys: [JRN-001]',
          'verification:',
          '  - id: VER-SI-1',
          '    kind: non-executable',
          '    rule: Narrative vision',
          '    rationale: Non-runtime section',
          '---',
          '# Intro',
        ].join('\n')
      );
    }
  );

  registry.given(
    'every instantiated architecture document declares a required non-empty verification[] contract (executable entries linked to automated tests or .feature tags with active passing B6-R2 evidence in reports/verification-evidence.json, and non-runtime sections using kind non-executable with a non-empty rationale)',
    () => {
      writeRel('tests/spec098.spec.ts', '// Cites: CMP-SPEC-098, VER-SC-1\nexport const ok = true;\n');
    }
  );

  registry.given(
    'every executable CMP-* (service, dll, function) declares required architecture-boundaries whose source-paths match source files in fresh-disk code-graph with zero forbidden or out-of-policy imports',
    () => {
      writeRel('src/mod/index.ts', 'export const mod = 1;\n');
      writeRel(
        'specs/architecture/CMP-SPEC-098.md',
        '---\nid: CMP-SPEC-098\ntype: component\ntitle: Spec Component\nstatus: accepted\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nimplements-use-cases: [UC-098-ARCHITECTURE-VERIFICATION-COVERAGE]\nhosted-in-enclave: SEC-ENC-DMZ\nverification:\n  - id: VER-SC-1\n    kind: fitness-function\n    rule: Zero cross-component imports\n    verified-by-tests: [tests/spec098.spec.ts]\narchitecture-boundaries:\n  source-paths: [src/mod/**/*.ts]\n  allowed-dependencies: []\n---\n# CMP\n'
      );
      const rev = initGitRepo(repoRoot);
      const digest = contentDigestFile(path.join(repoRoot, 'specs/architecture/CMP-SPEC-098.md'));
      writeRel(
        'reports/verification-evidence.json',
        JSON.stringify({
          format: 'pdac-verification-evidence/v1alpha1',
          provider: 'vitest-bdd',
          'run-id': 'bdd-spec098-nominal',
          revision: rev,
          results: [
            {
              'test-id': 'EV-SPEC-1',
              level: 'component',
              outcome: 'passed',
              citations: [{ id: 'CMP-SPEC-098', digest }],
            },
          ],
        })
      );
    }
  );

  registry.when(
    'Gate 8 (aisdlc verify schemas) and dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture, standalone or orchestrated inside aisdlc verify all) execute',
    () => {
      schemaRes = verifyArtifactsSchemas({ rootDir: repoRoot });
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      archRes = verifyArch!({ rootDir: repoRoot });
    }
  );

  registry.then(
    'Gate 8 validates all instantiated minimal and full arc42 artifacts against all 13 closed schemas with zero legacy exemptions',
    () => {
      assert.ok(schemaRes);
      assert.equal(schemaRes.success, true);
    }
  );

  registry.given(
    'Gate 15 confirms test linkage, exact anchored or unanchored evidence, non-executable rationales, and component boundary fitness without duplicating execution inside Gate 2 (traceability) or Gate 4 (testing)',
    () => {
      assert.ok(archRes);
      assert.equal(archRes.success, true);
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );

  registry.given(
    'a repository exhibiting a breaking v7 schema omission (missing/empty verification[], legacy type adr, or missing architecture-boundaries on an executable CMP-*), an unlinked executable check, B6-R2 anchored partial-pass masking (anchor check-A without evidence for sibling check-B), a blank non-executable rationale, a zero-match source-paths glob, or a forbidden or out-of-policy code-graph import',
    () => {
      resetRepo('aisdlc-bdd-spec098-inv-');
      writeRel(
        'specs/architecture/ADR-0989-OMIT.md',
        '---\nid: ADR-0989-OMIT\ntype: adr\ntitle: Legacy ADR\nstatus: accepted\nversion: 1.0.0\ndeciders: [a]\ndecision-date: "2026-12-30"\naffects-components: [CMP-A]\n---\n# Omit\n'
      );
    }
  );

  registry.when(
    'Gate 8 (aisdlc verify schemas) or dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture, standalone or via aisdlc verify all) executes',
    () => {
      schemaRes = verifyArtifactsSchemas({ rootDir: repoRoot });
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      archRes = verifyArch!({ rootDir: repoRoot });
    }
  );

  registry.then(
    'the gate fails closed with deterministic actionable diagnostics citing the artifact ID, check or boundary rule, and workspace-relative POSIX path',
    () => {
      assert.ok(schemaRes && archRes);
      assert.equal(schemaRes.success && archRes.success, false);
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );

  registry.given(
    'an instantiated arc42 artifact or MCP verify_architecture call presenting a path traversal, unconfined MCP root, symlink escape, .git target, pathological glob, stale cache or MAX_INDEX_FILES truncation, or malformed/poisoned YAML frontmatter',
    () => {
      resetRepo('aisdlc-bdd-spec098-sec-');
      writeRel(
        'specs/architecture/CMP-BAD-GLOB.md',
        '---\nid: CMP-BAD-GLOB\ntype: component\ntitle: Bad Glob\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-BG-1\n    kind: non-executable\n    rule: Bad glob\n    rationale: Testing\narchitecture-boundaries:\n  source-paths: ["../outside/**/*.ts"]\n---\n# Bad Glob\n'
      );
    }
  );

  registry.then(
    'the gate rejects the unsafe input fail-closed in bounded linear time without reading external files, leaking raw caller paths, or mutating Object.prototype',
    () => {
      assert.ok(schemaRes && archRes);
      assert.equal(schemaRes.success && archRes.success, false);
      assert.equal(({} as Record<string, unknown>).polluted, undefined);
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );

  registry.given(
    'a repository containing architecture verification failures alongside incidental emails, secrets, or host OS paths',
    () => {
      resetRepo('aisdlc-bdd-spec098-priv-');
      writeRel('src/infra/db.ts', 'export const db = 1;\n');
      writeRel('src/app/a.ts', "import { db } from '../infra/db.js';\n// dev@example.com SECRET_SPEC_098\nexport const x = db;\n");
      writeRel(
        'specs/architecture/CMP-PRIV-098.md',
        '---\nid: CMP-PRIV-098\ntype: component\ntitle: Priv\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-PR-1\n    kind: non-executable\n    rule: Priv\n    rationale: RATIONALE_PRIVATE_SPEC_098\narchitecture-boundaries:\n  source-paths: [src/app/**/*.ts]\n  forbidden-dependencies: [src/infra/**]\n---\n# Priv\n'
      );
    }
  );

  registry.when(
    'Gate 8 (aisdlc verify schemas), dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture), or aisdlc verify all reports violations',
    () => {
      schemaRes = verifyArtifactsSchemas({ rootDir: repoRoot });
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      archRes = verifyArch!({ rootDir: repoRoot });
    }
  );

  registry.then(
    'every emitted path in CLI diagnostics, MCP verify_architecture responses, and reports/verification-evidence.json is a repoRoot-relative POSIX path with zero host path prefixes, raw assertConfinedPath err.message, raw js-yaml mark.snippet, source snippets, secrets, or raw rationale prose leaked',
    () => {
      assert.ok(archRes);
      const serialized = JSON.stringify({ schema: schemaRes, arch: archRes });
      assert.equal(serialized.includes(repoRoot), false);
      assert.equal(serialized.includes('dev@example.com'), false);
      assert.equal(serialized.includes('SECRET_SPEC_098'), false);
      assert.equal(serialized.includes('RATIONALE_PRIVATE_SPEC_098'), false);
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );
}
