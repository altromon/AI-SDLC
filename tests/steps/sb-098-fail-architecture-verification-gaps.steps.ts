/**
 * BDD Step Definitions for SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
 * Cites: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS, FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
 * Tag: @SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS @automated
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
  failedArtifacts: number;
  violations: Array<{ code: string; artifactId: string; file: string; checkId?: string; message: string }>;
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

  const writeRel = (rel: string, content: string): void => {
    const full = path.join(repoRoot, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  };

  registry.given(
    'a repository with instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ exhibiting one or more fail-closed violations: (a) missing or empty verification[] on any instantiated minimal or full arc42 document or legacy type adr instead of canonical architecture-decision-record; (b) missing architecture-boundaries on an executable CMP (implementation-type in service, dll, or function); (c) an executable verification[] entry lacking deterministic automated test linkage or lacking active passing evidence in reports/verification-evidence.json; (d) anchored partial-pass masking where reports/verification-evidence.json records an anchored passing citation (anchor check-A) on an architecture artifact while sibling executable check check-B on that artifact has no matching evidence; (e) a kind non-executable verification[] entry with missing or blank rationale; (f) a CMP architecture-boundaries.source-paths glob matching zero source files (on executable or composite CMP); or (g) a code-graph import violating forbidden-dependencies or a cross-component import escaping allowed-dependencies (including allowed-dependencies set to an empty list)',
    () => {
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-bdd-sb098-fail-'));
      // (a) legacy type: adr
      writeRel(
        'specs/architecture/ADR-0982-LEGACY.md',
        '---\nid: ADR-0982-LEGACY\ntype: adr\ntitle: Legacy ADR\nstatus: accepted\nversion: 1.0.0\ndeciders: [architect]\ndecision-date: "2026-12-30"\naffects-components: [CMP-FAIL]\n---\n# Legacy\n'
      );
      // (b) executable CMP missing architecture-boundaries
      writeRel(
        'specs/architecture/CMP-NO-BOUND.md',
        [
          '---',
          'id: CMP-NO-BOUND',
          'type: component',
          'title: Missing Boundaries',
          'status: approved',
          'version: 1.0.0',
          'level: 2',
          'implementation-type: service',
          'enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: VER-NB-1',
          '    kind: non-executable',
          '    rule: Blank rationale test',
          '    rationale: "   "',
          '---',
          '# Missing Boundaries',
        ].join('\n')
      );
      // (d) anchored partial-pass masking + (g) forbidden import
      writeRel('src/infra/db.ts', 'export const db = 1;\n');
      writeRel('src/domain/svc.ts', "import { db } from '../infra/db.js';\nexport const v = db;\n");
      writeRel('tests/mask.spec.ts', '// Cites: CMP-MASK, CHK-A, CHK-B\nexport const t = 1;\n');
      writeRel(
        'specs/architecture/CMP-MASK.md',
        [
          '---',
          'id: CMP-MASK',
          'type: component',
          'title: Anchored Masking Component',
          'status: approved',
          'version: 1.0.0',
          'level: 2',
          'implementation-type: dll',
          'enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: CHK-A',
          '    kind: contract-test',
          '    rule: Check A',
          '    verified-by-tests: [tests/mask.spec.ts]',
          '  - id: CHK-B',
          '    kind: contract-test',
          '    rule: Check B unverified sibling',
          '    verified-by-tests: [tests/mask.spec.ts]',
          'architecture-boundaries:',
          '  source-paths: [src/domain/**/*.ts]',
          '  allowed-dependencies: []',
          '  forbidden-dependencies: [src/infra/**]',
          '---',
          '# CMP-MASK',
        ].join('\n')
      );
      // (f) zero-match source-paths
      writeRel(
        'specs/architecture/CMP-ZERO.md',
        [
          '---',
          'id: CMP-ZERO',
          'type: component',
          'title: Zero Match Component',
          'status: approved',
          'version: 1.0.0',
          'level: 1',
          'implementation-type: composite',
          'enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: VER-ZERO-1',
          '    kind: non-executable',
          '    rule: Zero match check',
          '    rationale: Valid rationale for composite',
          'architecture-boundaries:',
          '  source-paths: [src/does-not-exist/**/*.ts]',
          '---',
          '# CMP-ZERO',
        ].join('\n')
      );
      const rev = initGitRepo(repoRoot);
      const maskDigest = contentDigestFile(path.join(repoRoot, 'specs/architecture/CMP-MASK.md'));
      writeRel(
        'reports/verification-evidence.json',
        JSON.stringify({
          format: 'pdac-verification-evidence/v1alpha1',
          provider: 'vitest-bdd',
          'run-id': 'bdd-sb098-fail',
          revision: rev,
          results: [
            {
              'test-id': 'EV-MASK-A',
              level: 'component',
              outcome: 'passed',
              citations: [{ id: 'CMP-MASK', digest: maskDigest, anchor: 'CHK-A' }],
            },
          ],
        })
      );
    }
  );

  registry.when(
    'Gate 8 (aisdlc verify schemas) or dedicated Gate 15 (aisdlc verify architecture / MCP verify_architecture, standalone or orchestrated inside aisdlc verify all) is executed against the repository',
    () => {
      schemaRes = verifyArtifactsSchemas({ rootDir: repoRoot });
      const verifyArch = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
      assert.equal(typeof verifyArch, 'function', 'verifyArchitectureCoverage must be exported from @aisdlc/core');
      archRes = verifyArch!({ rootDir: repoRoot });
    }
  );

  registry.then(
    'Gate 8 or Gate 15 fails closed with deterministic actionable diagnostics identifying the offending architecture artifact ID, verification entry ID or boundary rule, and exact violation kind (schema violation for missing/empty verification[], disallowed legacy type adr, or missing architecture-boundaries on executable CMP; missing test linkage or missing/failing evidence; unverified sibling check under anchored partial-pass masking; missing non-executable rationale; zero-matched source-paths glob; or forbidden/disallowed import edge)',
    () => {
      assert.ok(schemaRes && archRes);
      assert.equal(schemaRes.success, false, 'Gate 8 must fail closed on legacy type adr and missing boundaries');
      assert.equal(archRes.success, false, 'Gate 15 must fail closed on architecture verification gaps');
      const codes = new Set(archRes.violations.map((v) => v.code));
      assert.ok(codes.has('MISSING_VERIFICATION_EVIDENCE'), 'Anchored CHK-A must NOT mask sibling CHK-B');
      const missingForMask = archRes.violations.filter(
        (v) => v.code === 'MISSING_VERIFICATION_EVIDENCE' && v.artifactId === 'CMP-MASK'
      );
      assert.equal(
        missingForMask.some((v) => v.checkId === 'CHK-A'),
        false,
        'Anchored CHK-A with fresh passing evidence must NOT be flagged as MISSING_VERIFICATION_EVIDENCE'
      );
      assert.equal(
        missingForMask.some((v) => v.checkId === 'CHK-B'),
        true,
        'Unverified sibling CHK-B must be flagged as MISSING_VERIFICATION_EVIDENCE'
      );
      assert.ok(codes.has('ZERO_MATCH_SOURCE_PATHS'), 'Zero-match source-paths must fail closed');
      assert.ok(
        codes.has('FORBIDDEN_DEPENDENCY_IMPORT') || codes.has('DISALLOWED_DEPENDENCY_IMPORT'),
        'Parent-relative forbidden/disallowed import must fail closed'
      );
    }
  );

  registry.given(
    'LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE transitions to AVC-FAILED so legacy gaps, partial-pass masking, and silent false-green architecture checks are strictly blocked',
    () => {
      assert.ok(archRes);
      assert.ok(archRes.failedArtifacts > 0);
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  );
}
