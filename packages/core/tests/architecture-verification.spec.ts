// Architecture Verification: CMP-083-PDAC-V03-ENGINE
/**
 * RED Phase Unit, Contract, Security & Privacy Test Suite for CHG-098 (@aisdlc/core)
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS,
 *        SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE,
 *        SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS,
 *        TSK-098-01, TSK-098-02, TSK-098-03
 * Tag: @CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @automated @regression
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import * as core from '../src/index.js';
import {
  contentDigestFile,
  TYPE_TO_SCHEMA_MAP,
  validateArtifactSchema,
  verifyArtifactsSchemas,
} from '../src/index.js';
import { parseSafeYamlObject } from '../src/pdac/yaml-frontmatter.js';
import * as evidenceMod from '../src/pdac/validators-citations-evidence.js';
import { verifyVerificationEvidenceWithTargets } from '../src/pdac/validators-citations-evidence.js';
import { resolveImportTargets } from '../src/code-graph/import-resolver.js';
import { extractPolyglotFileSync } from '../src/code-graph/adapters/polyglot-fallback-adapter.js';
import { buildCodeGraphDocumentSync } from '../src/code-graph/sync-index.js';
import {
  assertAllAncestorConfinedFile,
  containsTokenOnBoundary,
  discoverArchitectureArtifacts,
  evaluateArchitectureVerificationEntries,
  evaluateComponentBoundaries,
  matchSafeGlob,
  scanWorkspaceTestsForArchitectureIds,
  validateBoundaryGlobPattern,
} from '../src/verifiers/architecture-verification.js';

const REPO_ROOT = path.resolve(__dirname, '../../..');

type ArchVerifyResult = {
  success: boolean;
  evaluatedArtifacts: number;
  compliantArtifacts: number;
  failedArtifacts: number;
  artifacts: Array<{
    id: string;
    type: string;
    file: string;
    executableChecks: number;
    verifiedExecutableChecks: number;
    nonExecutableChecks: number;
    boundaryRulesChecked: number;
    matchedSourceFiles: number;
    status: 'COMPLIANT' | 'FAILED';
    violations: Array<{ code: string; artifactId: string; file: string; checkId?: string; message: string }>;
  }>;
  violations: Array<{
    code: string;
    artifactId: string;
    artifactType: string;
    file: string;
    ruleKind: string;
    checkId?: string;
    sourceFile?: string;
    targetImport?: string;
    message: string;
  }>;
};

type ArchVerifyFn = (opts: { rootDir: string }) => ArchVerifyResult;
type EvidenceWithTargetsFn = (
  rootDir: string,
  evidenceRelPath?: string
) => {
  diagnostics: Array<{ code: string; message: string }>;
  passedTargetIds: ReadonlySet<string>;
  passedCheckAnchors: ReadonlyMap<string, ReadonlySet<string>>;
};

function getVerifyArchitectureCoverage(): ArchVerifyFn {
  const fn = (core as Record<string, unknown>).verifyArchitectureCoverage as ArchVerifyFn | undefined;
  expect(typeof fn, 'verifyArchitectureCoverage must be exported from @aisdlc/core').toBe('function');
  return fn!;
}

function getVerifyEvidenceWithTargets(): EvidenceWithTargetsFn {
  const fn = (evidenceMod as Record<string, unknown>).verifyVerificationEvidenceWithTargets as
    | EvidenceWithTargetsFn
    | undefined;
  expect(typeof fn, 'verifyVerificationEvidenceWithTargets must be exported from validators-citations-evidence.ts').toBe(
    'function'
  );
  return fn!;
}

function initGitRepo(dir: string): string {
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['config', 'user.email', 'qa@example.test'], { cwd: dir });
  execFileSync('git', ['config', 'user.name', 'QA'], { cwd: dir });
  execFileSync('git', ['add', '.'], { cwd: dir });
  execFileSync('git', ['commit', '-q', '-m', 'seed'], { cwd: dir });
  return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf-8' }).trim();
}

const ALL_13_ARC42_DOCS: Array<{
  name: string;
  type: string;
  schemaRel: string;
  validDoc: Record<string, unknown>;
}> = [
  {
    name: '01 introduction-and-goals (minimal)',
    type: 'architecture-introduction',
    schemaRel: 'schemas/architecture/introduction-and-goals.schema.json',
    validDoc: {
      id: 'ARCH-INTRO-001',
      type: 'architecture-introduction',
      title: 'Intro and Goals',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 1,
      'naf-perspective': 'Enterprise & Capability',
      'cites-product-actors': ['ACT-HUMAN-ENGINEER'],
      'cites-quality-goals': ['QR-001'],
      'cites-journeys': ['JRN-001'],
      verification: [{ id: 'VER-INTRO-01', kind: 'non-executable', rule: 'Vision reviewed', rationale: 'Narrative section' }],
    },
  },
  {
    name: '02 architecture-constraints (full)',
    type: 'architecture-constraints',
    schemaRel: 'schemas/architecture/architecture-constraints.schema.json',
    validDoc: {
      id: 'ARCH-CONSTR-001',
      type: 'architecture-constraints',
      title: 'Architecture Constraints',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 2,
      'naf-perspective': 'Constraints',
      constraints: ['CON-001'],
      verification: [{ id: 'VER-CONSTR-01', kind: 'non-executable', rule: 'Org constraints', rationale: 'Governance policy' }],
    },
  },
  {
    name: '03 context-and-scope (full)',
    type: 'context-and-scope',
    schemaRel: 'schemas/architecture/context-and-scope.schema.json',
    validDoc: {
      id: 'ARCH-CTX-001',
      type: 'context-and-scope',
      title: 'Context and Scope',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 3,
      'naf-perspective': 'Operational Context',
      'operational-exchanges': ['OIE-001'],
      verification: [{ id: 'VER-CTX-01', kind: 'non-executable', rule: 'Context boundary reviewed', rationale: 'Diagrammatic' }],
    },
  },
  {
    name: '04 solution-strategy (full)',
    type: 'solution-strategy',
    schemaRel: 'schemas/architecture/solution-strategy.schema.json',
    validDoc: {
      id: 'ARCH-STRAT-001',
      type: 'solution-strategy',
      title: 'Solution Strategy',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 4,
      'naf-perspective': 'Solution Strategy',
      strategies: ['STRAT-001'],
      verification: [{ id: 'VER-STRAT-01', kind: 'non-executable', rule: 'Strategy reviewed', rationale: 'Architectural strategy' }],
    },
  },
  {
    name: '05 level-1-whitebox (full)',
    type: 'building-blocks-level-1',
    schemaRel: 'schemas/architecture/level-1-whitebox.schema.json',
    validDoc: {
      id: 'ARCH-L1-001',
      type: 'building-blocks-level-1',
      title: 'Level 1 Whitebox',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 5,
      'naf-perspective': 'Logical Architecture',
      'contains-components': ['CMP-CORE'],
      verification: [{ id: 'VER-L1-01', kind: 'non-executable', rule: 'L1 decomposition reviewed', rationale: 'Logical view' }],
    },
  },
  {
    name: '05 component (minimal)',
    type: 'component',
    schemaRel: 'schemas/architecture/component.schema.json',
    validDoc: {
      id: 'CMP-CORE',
      type: 'component',
      title: 'Core Component',
      status: 'accepted',
      version: '1.0.0',
      level: 2,
      'implementation-type': 'dll',
      'implements-use-cases': ['UC-098-ARCHITECTURE-VERIFICATION-COVERAGE'],
      'hosted-in-enclave': 'SEC-ENC-DMZ',
      verification: [{ id: 'VER-CMP-01', kind: 'fitness-function', rule: 'Zero forbidden imports' }],
      'architecture-boundaries': { 'source-paths': ['src/core/**/*.ts'], 'allowed-dependencies': [] },
    },
  },
  {
    name: '06 runtime-view (full)',
    type: 'runtime-view',
    schemaRel: 'schemas/architecture/runtime-view.schema.json',
    validDoc: {
      id: 'ARCH-RUN-001',
      type: 'runtime-view',
      title: 'Runtime View',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 6,
      'naf-perspective': 'Runtime Scenarios',
      sequences: ['SEQ-001'],
      verification: [{ id: 'VER-RUN-01', kind: 'e2e', rule: 'Runtime flow verified' }],
    },
  },
  {
    name: '07 deployment-view (full)',
    type: 'deployment-view',
    schemaRel: 'schemas/architecture/deployment-view.schema.json',
    validDoc: {
      id: 'ARCH-DEP-001',
      type: 'deployment-view',
      title: 'Deployment View',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 7,
      'naf-perspective': 'Physical Resources',
      'deployment-nodes': ['RES-001'],
      verification: [{ id: 'VER-DEP-01', kind: 'infra-test', rule: 'Deployment verified' }],
    },
  },
  {
    name: '08 cross-cutting-concepts (full)',
    type: 'cross-cutting-concepts',
    schemaRel: 'schemas/architecture/cross-cutting-concepts.schema.json',
    validDoc: {
      id: 'ARCH-CROSS-001',
      type: 'cross-cutting-concepts',
      title: 'Cross Cutting Concepts',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 8,
      'naf-perspective': 'Security & Cross-Cutting',
      'security-enclaves': ['SEC-ENC-DMZ'],
      verification: [{ id: 'VER-CROSS-01', kind: 'contract-test', rule: 'Security concept verified' }],
    },
  },
  {
    name: '09 adr (minimal)',
    type: 'architecture-decision-record',
    schemaRel: 'schemas/architecture/adr.schema.json',
    validDoc: {
      id: 'ADR-001',
      type: 'architecture-decision-record',
      title: 'Sample Decision Record',
      status: 'accepted',
      version: '1.0.0',
      deciders: ['agent-system-architect'],
      'decision-date': '2026-12-30',
      'affects-components': ['CMP-CORE'],
      verification: [{ id: 'VER-ADR-01', kind: 'contract-test', rule: 'ADR enforced' }],
    },
  },
  {
    name: '10 quality-requirements (full)',
    type: 'quality-requirements',
    schemaRel: 'schemas/architecture/quality-requirements.schema.json',
    validDoc: {
      id: 'ARCH-QUAL-001',
      type: 'quality-requirements',
      title: 'Quality Requirements',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 10,
      'naf-perspective': 'Quality Scenarios',
      'cites-quality-requirements': ['QR-001'],
      verification: [{ id: 'VER-QUAL-01', kind: 'performance', rule: 'Latency SLA verified' }],
    },
  },
  {
    name: '11 risks-and-technical-debt (full)',
    type: 'risks-and-technical-debt',
    schemaRel: 'schemas/architecture/risks-and-technical-debt.schema.json',
    validDoc: {
      id: 'ARCH-RISK-001',
      type: 'risks-and-technical-debt',
      title: 'Risks and Technical Debt',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 11,
      'naf-perspective': 'Risk Management',
      risks: ['RSK-001'],
      verification: [{ id: 'VER-RISK-01', kind: 'non-executable', rule: 'Risk register reviewed', rationale: 'Governance register' }],
    },
  },
  {
    name: '12 glossary (full)',
    type: 'architecture-glossary',
    schemaRel: 'schemas/architecture/glossary.schema.json',
    validDoc: {
      id: 'ARCH-GLOSS-001',
      type: 'architecture-glossary',
      title: 'Architecture Glossary',
      status: 'approved',
      version: '1.0.0',
      'arc42-section': 12,
      'naf-perspective': 'Architecture Vocabulary',
      'cites-domain-terms': ['TERM-001'],
      verification: [{ id: 'VER-GLOSS-01', kind: 'non-executable', rule: 'Glossary reviewed', rationale: 'Documentation only' }],
    },
  },
];

describe('CHG-098: Breaking v7 Architecture Verification Coverage & Gate 15 (@aisdlc/core)', () => {
  const tmpDirs: string[] = [];

  function makeTmpDir(prefix: string): string {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
    tmpDirs.push(dir);
    return dir;
  }

  function writeRel(root: string, relPath: string, content: string): string {
    const full = path.join(root, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
    return full;
  }

  afterEach(() => {
    while (tmpDirs.length > 0) {
      const d = tmpDirs.pop()!;
      fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    }
  });

  // =========================================================================
  // TSK-098-01: Strict v7 Closed Schemas, B6-R2 Evidence Schema & Registry
  // =========================================================================
  describe('TSK-098-01: Strict v7 Closed arc42 Schemas (13), B6-R2 Evidence & Registry', () => {
    it.each(ALL_13_ARC42_DOCS)(
      '@nominal registers $type and validates valid v7 $name against $schemaRel',
      ({ type, schemaRel, validDoc }) => {
        expect(TYPE_TO_SCHEMA_MAP[type]).toBe(schemaRel);
        const res = validateArtifactSchema(validDoc, schemaRel, REPO_ROOT);
        expect(res.valid, `Expected ${schemaRel} to accept valid v7 doc: ${res.errors.join('; ')}`).toBe(true);
      }
    );

    it.each(ALL_13_ARC42_DOCS)(
      '@invalid rejects missing or empty verification[] on $name',
      ({ schemaRel, validDoc }) => {
        const missingVer = { ...validDoc };
        delete missingVer.verification;
        expect(validateArtifactSchema(missingVer, schemaRel, REPO_ROOT).valid).toBe(false);

        const emptyVer = { ...validDoc, verification: [] };
        expect(validateArtifactSchema(emptyVer, schemaRel, REPO_ROOT).valid).toBe(false);
      }
    );

    it.each(['service', 'dll', 'function'] as const)(
      '@invalid executable CMP-* (implementation-type: %s) omitting architecture-boundaries fails closed',
      (implType) => {
        const doc = {
          id: 'CMP-EXEC-MISSING',
          type: 'component',
          title: 'Executable Missing Boundaries',
          status: 'accepted',
          version: '1.0.0',
          level: 2,
          'implementation-type': implType,
          'implements-use-cases': ['UC-098-ARCHITECTURE-VERIFICATION-COVERAGE'],
          'hosted-in-enclave': 'SEC-ENC-DMZ',
          verification: [{ id: 'VER-CMP-01', kind: 'fitness-function', rule: 'Check boundaries' }],
        };
        const res = validateArtifactSchema(doc, 'schemas/architecture/component.schema.json', REPO_ROOT);
        expect(res.valid).toBe(false);
      }
    );

    it('@boundary composite CMP-* passes at level 1 without architecture-boundaries and fails closed at level !== 1', () => {
      const baseComposite = {
        id: 'CMP-COMP-L1',
        type: 'component',
        title: 'Composite Container',
        status: 'accepted',
        version: '1.0.0',
        'implementation-type': 'composite',
        'implements-use-cases': ['UC-098-ARCHITECTURE-VERIFICATION-COVERAGE'],
        'hosted-in-enclave': 'SEC-ENC-DMZ',
        verification: [{ id: 'VER-COMP-01', kind: 'non-executable', rule: 'Logical container', rationale: 'No standalone source' }],
      };
      expect(
        validateArtifactSchema({ ...baseComposite, level: 1 }, 'schemas/architecture/component.schema.json', REPO_ROOT).valid
      ).toBe(true);
      expect(
        validateArtifactSchema({ ...baseComposite, level: 2 }, 'schemas/architecture/component.schema.json', REPO_ROOT).valid
      ).toBe(false);
      expect(
        validateArtifactSchema({ ...baseComposite, level: 3 }, 'schemas/architecture/component.schema.json', REPO_ROOT).valid
      ).toBe(false);
    });

    it.each([
      ['legacy type: adr', 'specs/architecture/ADR-001.md', '---\nid: ADR-001\ntype: adr\ntitle: Legacy\nstatus: accepted\nversion: 1.0.0\n---\n# Legacy\n'],
      ['unmapped custom type', 'architecture/custom.md', '---\nid: ARCH-CUST-1\ntype: custom-unmapped-arch\ntitle: Custom\nstatus: draft\nversion: 1.0.0\n---\n# Custom\n'],
      ['missing frontmatter', 'docs/architecture/no-fm.md', '# Missing Frontmatter\nNo YAML here.\n'],
      ['missing id', 'specs/architecture/no-id.md', '---\ntype: component\ntitle: Missing ID\nstatus: approved\nversion: 1.0.0\n---\n# Missing ID\n'],
    ])('@invalid verifyArtifactsSchemas fails closed on %s inside architecture dirs', (_label, relPath, content) => {
      const dir = makeTmpDir('aisdlc-tsk09801-fc-');
      writeRel(dir, relPath, content);
      const res = verifyArtifactsSchemas({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.length).toBeGreaterThan(0);
      expect(JSON.stringify(res.violations)).not.toContain(dir);
    });

    it('@nominal @invalid B6-R2 verification-evidence.schema.json accepts architecture IDs, rejects extra properties, and keeps productArtifactId untouched', () => {
      const sha = 'sha256:' + 'a'.repeat(64);
      const validEvidence = {
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'vitest',
        'run-id': 'run-arch-1',
        revision: '0123456789abcdef0123456789abcdef01234567',
        results: [
          {
            'test-id': 'EV-ARCH-1',
            level: 'component',
            outcome: 'passed',
            citations: [
              { id: 'CMP-CORE', digest: sha, anchor: 'VER-CMP-01' },
              { id: 'ADR-098-GATE', digest: sha },
              { id: 'ARCH-INTRO-001', digest: sha },
              { id: 'ARCH-GLOSS-001', digest: sha },
            ],
          },
        ],
      };
      expect(validateArtifactSchema(validEvidence, 'schemas/product/verification-evidence.schema.json', REPO_ROOT).valid).toBe(true);

      const extraPropEvidence = {
        ...validEvidence,
        results: [
          {
            'test-id': 'EV-ARCH-2',
            level: 'component',
            outcome: 'passed',
            citations: [{ id: 'CMP-CORE', digest: sha, unexpectedField: 'disallowed' }],
          },
        ],
      };
      expect(validateArtifactSchema(extraPropEvidence, 'schemas/product/verification-evidence.schema.json', REPO_ROOT).valid).toBe(false);

      const commonSchema = JSON.parse(
        fs.readFileSync(path.join(REPO_ROOT, 'schemas/product/common.schema.json'), 'utf-8')
      ) as { $defs: Record<string, { pattern?: string }> };
      expect(commonSchema.$defs.evidenceTargetId).toBeDefined();
      expect(commonSchema.$defs.evidenceCitationRecord).toBeDefined();
      expect(commonSchema.$defs.productArtifactId.pattern).not.toContain('CMP|');
      expect(commonSchema.$defs.productArtifactId.pattern).not.toContain('ADR|');
    });

    it('@privacy parseSafeYamlObject strips js-yaml mark.snippet so raw secret lines never leak', () => {
      const secretLine = 'api_secret: [unclosed_SECRET_YAML_TOKEN_9988';
      const parsed = parseSafeYamlObject(`id: ADR-1\n${secretLine}\n`, 'specs/architecture/ADR-1.md');
      expect(parsed.ok).toBe(false);
      const serialized = JSON.stringify(parsed.diagnostics);
      expect(serialized).not.toContain('SECRET_YAML_TOKEN_9988');
      expect(serialized).not.toContain('api_secret:');
    });

    it('@nominal all 13 templates/architecture/*.template.md pass validateArtifactSchema', () => {
      const tplDir = path.join(REPO_ROOT, 'templates', 'architecture');
      const tplFiles = fs.readdirSync(tplDir).filter((f) => f.endsWith('.template.md'));
      expect(tplFiles.length).toBeGreaterThanOrEqual(13);
      for (const file of tplFiles) {
        const raw = fs.readFileSync(path.join(tplDir, file), 'utf-8');
        const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        expect(fmMatch, `Template ${file} must have YAML frontmatter`).not.toBeNull();
        const parsed = parseSafeYamlObject(fmMatch![1], `templates/architecture/${file}`);
        expect(parsed.ok, `Template ${file} frontmatter must parse cleanly`).toBe(true);
        const type = String(parsed.data?.type ?? '');
        const schemaRel = TYPE_TO_SCHEMA_MAP[type];
        expect(schemaRel, `Template ${file} type '${type}' must be mapped in TYPE_TO_SCHEMA_MAP`).toBeDefined();
        const v = validateArtifactSchema(parsed.data!, schemaRel, REPO_ROOT);
        expect(v.valid, `Template ${file} failed ${schemaRel}: ${v.errors.join('; ')}`).toBe(true);
      }
    });
  });

  // =========================================================================
  // TSK-098-02: architecture-verification.ts + code-graph Boundary Fitness
  // =========================================================================
  describe('TSK-098-02: architecture-verification.ts & code-graph Boundary Fitness', () => {
    it('@nominal discovers architecture/, docs/architecture/, specs/architecture/ and verifies explicit + implicit token-boundary test linkage', () => {
      const verifyArch = getVerifyArchitectureCoverage();
      const dir = makeTmpDir('aisdlc-tsk09802-nom-');

      writeRel(
        dir,
        'architecture/01_intro.md',
        '---\nid: ARCH-INTRO-1\ntype: architecture-introduction\ntitle: Intro\nstatus: approved\nversion: 1.0.0\narc42-section: 1\nnaf-perspective: Vision\nverification:\n  - id: VER-INT-1\n    kind: non-executable\n    rule: Narrative\n    rationale: Non-runtime intro\n---\n# Intro\n'
      );
      writeRel(
        dir,
        'docs/architecture/12_glossary.md',
        '---\nid: ARCH-GLOSS-1\ntype: architecture-glossary\ntitle: Glossary\nstatus: approved\nversion: 1.0.0\narc42-section: 12\nnaf-perspective: Vocab\nverification:\n  - id: VER-GL-1\n    kind: non-executable\n    rule: Terms\n    rationale: Docs only\n---\n# Glossary\n'
      );
      writeRel(dir, 'src/core/a.ts', 'export const a = 1;\n');
      writeRel(dir, 'tests/explicit.spec.ts', '// Cites: CMP-10, VER-CMP-10\nexport const t = 1;\n');
      writeRel(dir, 'tests/implicit.spec.ts', '// Cites: ADR-0010\nexport const t2 = 1;\n');
      writeRel(
        dir,
        'specs/architecture/CMP-10.md',
        '---\nid: CMP-10\ntype: component\ntitle: Component 10\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-CMP-10\n    kind: fitness-function\n    rule: Explicit linkage\n    verified-by-tests: [tests/explicit.spec.ts]\narchitecture-boundaries:\n  source-paths: [src/core/**/*.ts]\n  allowed-dependencies: []\n---\n# CMP-10\n'
      );
      writeRel(
        dir,
        'specs/architecture/ADR-0010.md',
        '---\nid: ADR-0010\ntype: architecture-decision-record\ntitle: Implicit ADR\nstatus: accepted\nversion: 1.0.0\ndeciders: [architect]\ndecision-date: "2026-12-30"\naffects-components: [CMP-10]\nverification:\n  - id: VER-ADR-10\n    kind: contract-test\n    rule: Implicit auto-discovered linkage\n---\n# ADR-0010\n'
      );
      // Token-boundary check: CMP-1 must NOT be satisfied by CMP-10 in tests/explicit.spec.ts
      writeRel(
        dir,
        'specs/architecture/CMP-1.md',
        '---\nid: CMP-1\ntype: component\ntitle: Component 1\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-CMP-1\n    kind: contract-test\n    rule: Must not match CMP-10 token\narchitecture-boundaries:\n  source-paths: [src/core/**/*.ts]\n---\n# CMP-1\n'
      );

      const rev = initGitRepo(dir);
      writeRel(
        dir,
        'reports/verification-evidence.json',
        JSON.stringify({
          format: 'pdac-verification-evidence/v1alpha1',
          provider: 'vitest',
          'run-id': 'run-tsk09802',
          revision: rev,
          results: [
            {
              'test-id': 'EV-1',
              level: 'component',
              outcome: 'passed',
              citations: [
                { id: 'CMP-10', digest: contentDigestFile(path.join(dir, 'specs/architecture/CMP-10.md')) },
                { id: 'ADR-0010', digest: contentDigestFile(path.join(dir, 'specs/architecture/ADR-0010.md')) },
                { id: 'CMP-1', digest: contentDigestFile(path.join(dir, 'specs/architecture/CMP-1.md')) },
              ],
            },
          ],
        })
      );

      const res = verifyArch({ rootDir: dir });
      expect(res.evaluatedArtifacts).toBe(5);
      expect(res.artifacts.find((a) => a.id === 'CMP-10')?.status).toBe('COMPLIANT');
      expect(res.artifacts.find((a) => a.id === 'ADR-0010')?.status).toBe('COMPLIANT');
      expect(res.artifacts.find((a) => a.id === 'CMP-1')?.status).toBe('FAILED');
      expect(res.violations.some((v) => v.artifactId === 'CMP-1' && v.code === 'MISSING_TEST_LINKAGE')).toBe(true);
    });

    it.each([
      ['self architecture file', 'specs/architecture/CMP-FOO.md'],
      ['non-test README.md', 'README.md'],
      ['non-existent file', 'tests/does-not-exist.spec.ts'],
      ['path traversal outside root', '../../etc/passwd'],
    ])('@security @invalid rejects spoofed verified-by-tests pointing to %s', (_label, targetPath) => {
      const verifyArch = getVerifyArchitectureCoverage();
      const dir = makeTmpDir('aisdlc-tsk09802-spoof-');
      writeRel(dir, 'README.md', 'CMP-FOO VER-FOO-1\n');
      writeRel(dir, 'src/foo/a.ts', 'export const a = 1;\n');
      writeRel(
        dir,
        'specs/architecture/CMP-FOO.md',
        `---\nid: CMP-FOO\ntype: component\ntitle: Foo\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-FOO-1\n    kind: contract-test\n    rule: Anti-spoof\n    verified-by-tests: ["${targetPath}"]\narchitecture-boundaries:\n  source-paths: [src/foo/**/*.ts]\n---\n# CMP-FOO\n`
      );
      const res = verifyArch({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(
        res.violations.some((v) => v.code === 'MISSING_TEST_LINKAGE' || v.code === 'UNSAFE_PATH_REFERENCE')
      ).toBe(true);
    });

    it('@boundary @invalid accepts non-executable with rationale and rejects blank/whitespace-only rationale', () => {
      const verifyArch = getVerifyArchitectureCoverage();
      const dir = makeTmpDir('aisdlc-tsk09802-rat-');
      writeRel(
        dir,
        'architecture/01_ok.md',
        '---\nid: ARCH-INTRO-OK\ntype: architecture-introduction\ntitle: Ok\nstatus: approved\nversion: 1.0.0\narc42-section: 1\nnaf-perspective: Vision\nverification:\n  - id: VER-OK-1\n    kind: non-executable\n    rule: Narrative\n    rationale: Valid auditable rationale\n---\n# Ok\n'
      );
      writeRel(
        dir,
        'architecture/02_blank.md',
        '---\nid: ARCH-CONSTR-BAD\ntype: architecture-constraints\ntitle: Bad\nstatus: approved\nversion: 1.0.0\narc42-section: 2\nnaf-perspective: Constraints\nverification:\n  - id: VER-BAD-1\n    kind: non-executable\n    rule: Blank rationale\n    rationale: "   \\t  "\n---\n# Bad\n'
      );
      const res = verifyArch({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.artifacts.find((a) => a.id === 'ARCH-INTRO-OK')?.status).toBe('COMPLIANT');
      expect(
        res.violations.some((v) => v.artifactId === 'ARCH-CONSTR-BAD' && v.code === 'MISSING_NON_EXECUTABLE_RATIONALE')
      ).toBe(true);
    });

    it('@security @boundary code-graph boundary fitness catches parent-relative ../, require(), dynamic import(), re-exports, allowed-dependencies: [], zero-match source-paths, and poisoned cache', () => {
      const verifyArch = getVerifyArchitectureCoverage();
      const dir = makeTmpDir('aisdlc-tsk09802-bnd-');

      // 1. Direct import-resolver check for parent-relative ../infra/db.js
      const nodes = {
        'src/domain/svc.ts': {
          path: 'src/domain/svc.ts',
          language: 'typescript',
          sha256: 'a',
          mtimeMs: 1,
          symbols: [],
          imports: ['../infra/db.js'],
          reexports: [],
        },
        'src/infra/db.ts': {
          path: 'src/infra/db.ts',
          language: 'typescript',
          sha256: 'b',
          mtimeMs: 1,
          symbols: [],
          imports: [],
          reexports: [],
        },
      };
      const resolved = resolveImportTargets('src/domain/svc.ts', '../infra/db.js', nodes as never);
      expect(resolved).toContain('src/infra/db.ts');

      // 2. Full engine test: require(), dynamic import(), export * from, allowed-dependencies: [], stale cache
      writeRel(dir, 'src/infra/db.ts', 'export const db = 1;\n');
      writeRel(
        dir,
        'src/domain/a.ts',
        [
          "export * from '../infra/db.js';",
          "const r = require('../infra/db.js');",
          "export async function load() { return import('../infra/db.js'); }",
          'export const ref = r;',
        ].join('\n')
      );
      // Poisoned cache hiding the forbidden import
      writeRel(dir, '.aisdlc/cache/code-graph.json', JSON.stringify({ version: '1.0', nodes: {}, edges: [] }));
      writeRel(
        dir,
        'specs/architecture/CMP-DOM.md',
        '---\nid: CMP-DOM\ntype: component\ntitle: Domain\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-DOM-1\n    kind: non-executable\n    rule: Boundary check\n    rationale: Tested via code-graph\narchitecture-boundaries:\n  source-paths: [src/domain/**/*.ts]\n  allowed-dependencies: []\n  forbidden-dependencies: [src/infra/**]\n---\n# CMP-DOM\n'
      );
      writeRel(
        dir,
        'specs/architecture/CMP-EMPTY.md',
        '---\nid: CMP-EMPTY\ntype: component\ntitle: Empty Source\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-EMP-1\n    kind: non-executable\n    rule: Zero match\n    rationale: Tested via code-graph\narchitecture-boundaries:\n  source-paths: [src/nonexistent/**/*.ts]\n---\n# CMP-EMPTY\n'
      );

      const res = verifyArch({ rootDir: dir });
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.artifactId === 'CMP-DOM' && v.code === 'FORBIDDEN_DEPENDENCY_IMPORT')).toBe(true);
      expect(res.violations.some((v) => v.artifactId === 'CMP-DOM' && v.code === 'DISALLOWED_DEPENDENCY_IMPORT')).toBe(true);
      expect(res.violations.some((v) => v.artifactId === 'CMP-EMPTY' && v.code === 'ZERO_MATCH_SOURCE_PATHS')).toBe(true);
    });

    it.each([
      ['> 2 globstar segments', 'a/**/b/**/c/**/*.ts'],
      ['> 4 wildcards per segment', 'src/a*b*c*d*e*f.ts'],
      ['> 256 chars', `src/${'a'.repeat(260)}.ts`],
      ['brace expansion', 'packages/{a,b}/**/*.ts'],
      ['extglob', 'src/@(foo|bar).ts'],
      ['parent traversal', '../outside/**/*.ts'],
      ['backslash separator', 'src\\domain\\*.ts'],
      ['.git target', '.git/**'],
    ])('@security @boundary rejects unsafe/ReDoS glob pattern (%s: %s)', (_label, badGlob) => {
      const verifyArch = getVerifyArchitectureCoverage();
      const dir = makeTmpDir('aisdlc-tsk09802-glob-');
      writeRel(
        dir,
        'specs/architecture/CMP-GLOB.md',
        `---\nid: CMP-GLOB\ntype: component\ntitle: Glob\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-G-1\n    kind: non-executable\n    rule: Glob guard\n    rationale: Security check\narchitecture-boundaries:\n  source-paths: ["${badGlob.replace(/\\/g, '\\\\')}"]\n---\n# Glob\n`
      );
      const t0 = Date.now();
      const res = verifyArch({ rootDir: dir });
      expect(Date.now() - t0).toBeLessThan(3000);
      expect(res.success).toBe(false);
      expect(res.violations.some((v) => v.code === 'UNSAFE_BOUNDARY_GLOB' || v.code === 'UNSAFE_PATH_REFERENCE')).toBe(true);
    });

    it('@security @privacy enforces symlink confinement and leaks zero host paths, usernames, raw rationale, emails, or secrets', () => {
      const verifyArch = getVerifyArchitectureCoverage();
      const dir = makeTmpDir('aisdlc-tsk09802-priv-');
      writeRel(dir, 'src/infra/secret.ts', 'export const k = 1;\n');
      writeRel(
        dir,
        'src/domain/leak.ts',
        "import { k } from '../infra/secret.js';\n// dev@example.com SECRET_LEAK_TOKEN_098\nexport const x = k;\n"
      );
      writeRel(
        dir,
        'specs/architecture/CMP-LEAK.md',
        '---\nid: CMP-LEAK\ntype: component\ntitle: Leak\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: VER-LK-1\n    kind: non-executable\n    rule: Leak check\n    rationale: SENSITIVE_RATIONALE_DO_NOT_ECHO\narchitecture-boundaries:\n  source-paths: [src/domain/**/*.ts]\n  forbidden-dependencies: [src/infra/**]\n---\n# Leak\n'
      );
      const res = verifyArch({ rootDir: dir });
      expect(res.success).toBe(false);
      const serialized = JSON.stringify(res);
      expect(serialized).not.toContain(dir);
      expect(serialized).not.toContain(dir.replace(/\\/g, '/'));
      expect(serialized).not.toContain('dev@example.com');
      expect(serialized).not.toContain('SECRET_LEAK_TOKEN_098');
      expect(serialized).not.toContain('SENSITIVE_RATIONALE_DO_NOT_ECHO');
    });
  });

  // =========================================================================
  // TSK-098-03: B6-R2b Evidence Anti-Masking
  // =========================================================================
  describe('TSK-098-03: B6-R2b verifyVerificationEvidenceWithTargets Anti-Masking', () => {
    it('@nominal @security separates unanchored passedTargetIds from anchored passedCheckAnchors and returns empty sets on failed outcome or stale revision', () => {
      const verifyEvidenceWithTargets = getVerifyEvidenceWithTargets();
      const dir = makeTmpDir('aisdlc-tsk09803-ev-');

      writeRel(
        dir,
        'specs/architecture/CMP-UNANCHORED.md',
        '---\nid: CMP-UNANCHORED\ntype: component\ntitle: Unanchored\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: ARCH-CHK-U1\n    kind: contract-test\n    rule: Unanchored check\narchitecture-boundaries:\n  source-paths: [src/**/*.ts]\n---\n# CMP-UNANCHORED\n'
      );
      writeRel(
        dir,
        'specs/architecture/CMP-ANCHORED.md',
        '---\nid: CMP-ANCHORED\ntype: component\ntitle: Anchored\nstatus: approved\nversion: 1.0.0\nlevel: 2\nimplementation-type: dll\nenclave: SEC-ENC-DMZ\nverification:\n  - id: ARCH-CHK-001\n    kind: contract-test\n    rule: Check 1\n  - id: ARCH-CHK-002\n    kind: contract-test\n    rule: Check 2 sibling\narchitecture-boundaries:\n  source-paths: [src/**/*.ts]\n---\n# CMP-ANCHORED\n'
      );

      const rev = initGitRepo(dir);
      const uDigest = contentDigestFile(path.join(dir, 'specs/architecture/CMP-UNANCHORED.md'));
      const aDigest = contentDigestFile(path.join(dir, 'specs/architecture/CMP-ANCHORED.md'));

      // 1. Passing unanchored + passing anchored (ARCH-CHK-001 only) + failed anchored (ARCH-CHK-002)
      writeRel(
        dir,
        'reports/verification-evidence.json',
        JSON.stringify({
          format: 'pdac-verification-evidence/v1alpha1',
          provider: 'vitest',
          'run-id': 'run-ev-1',
          revision: rev,
          results: [
            {
              'test-id': 'EV-U',
              level: 'component',
              outcome: 'passed',
              citations: [{ id: 'CMP-UNANCHORED', digest: uDigest }],
            },
            {
              'test-id': 'EV-A1',
              level: 'component',
              outcome: 'passed',
              citations: [{ id: 'CMP-ANCHORED', digest: aDigest, anchor: 'ARCH-CHK-001' }],
            },
            {
              'test-id': 'EV-A2',
              level: 'component',
              outcome: 'failed',
              citations: [{ id: 'CMP-ANCHORED', digest: aDigest, anchor: 'ARCH-CHK-002' }],
            },
          ],
        })
      );

      const res = verifyEvidenceWithTargets(dir);
      expect(res.passedTargetIds.has('CMP-UNANCHORED')).toBe(true);
      expect(res.passedTargetIds.has('CMP-ANCHORED')).toBe(false);
      expect(res.passedCheckAnchors.get('CMP-ANCHORED')?.has('ARCH-CHK-001')).toBe(true);
      expect(res.passedCheckAnchors.get('CMP-ANCHORED')?.has('ARCH-CHK-002')).toBe(false);

      // 2. Stale/mismatched revision must yield EMPTY sets
      writeRel(
        dir,
        'reports/verification-evidence.json',
        JSON.stringify({
          format: 'pdac-verification-evidence/v1alpha1',
          provider: 'vitest',
          'run-id': 'run-ev-stale',
          revision: 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeef',
          results: [
            {
              'test-id': 'EV-STALE',
              level: 'component',
              outcome: 'passed',
              citations: [{ id: 'CMP-UNANCHORED', digest: uDigest }],
            },
          ],
        })
      );

      const staleRes = verifyEvidenceWithTargets(dir);
      expect(staleRes.passedTargetIds.size).toBe(0);
      expect(staleRes.passedCheckAnchors.size).toBe(0);
    });
  });

  describe('Direct Unit Tests for Exported Gate 15 & Code-Graph Helpers', () => {
    it('exercises exported architecture-verification, sync-index, polyglot-adapter, and evidence helpers directly', () => {
      const dir = makeTmpDir('aisdlc-direct-helpers-');
      writeRel(dir, 'src/a.ts', 'export const a = 1;\n');
      writeRel(dir, 'src/mod.py', 'import os\ndef run():\n    return 1\n');
      writeRel(dir, 'tests/a.spec.ts', '// CMP-DIRECT-1\nexport const ok = true;\n');
      writeRel(
        dir,
        'architecture/CMP-DIRECT-1.md',
        [
          '---',
          'id: CMP-DIRECT-1',
          'type: component',
          'title: Direct Helper Component',
          'status: accepted',
          'version: 1.0.0',
          'level: 2',
          'implementation-type: dll',
          'implements-use-cases: [UC-001]',
          'hosted-in-enclave: SEC-ENC-DMZ',
          'verification:',
          '  - id: VER-DIRECT-1',
          '    kind: non-executable',
          '    rule: Direct unit check.',
          '    rationale: Verified directly in unit test.',
          'architecture-boundaries:',
          '  source-paths:',
          '    - src/a.ts',
          '---',
          '# CMP-DIRECT-1',
        ].join('\n')
      );

      expect(assertAllAncestorConfinedFile(dir, 'src/a.ts').ok).toBe(true);
      expect(assertAllAncestorConfinedFile(dir, '../escape.ts').ok).toBe(false);
      expect(discoverArchitectureArtifacts(dir)).toHaveLength(1);
      expect(validateBoundaryGlobPattern('src/**/*.ts')).toBeNull();
      expect(validateBoundaryGlobPattern('src/**/**/**/*.ts')).not.toBeNull();
      expect(matchSafeGlob('src/*.ts', 'src/a.ts')).toBe(true);
      expect(matchSafeGlob('other/*.ts', 'src/a.ts')).toBe(false);
      expect(containsTokenOnBoundary('// CMP-DIRECT-1 ok', 'CMP-DIRECT-1')).toBe(true);
      expect(containsTokenOnBoundary('XCMP-DIRECT-1X', 'CMP-DIRECT-1')).toBe(false);

      const scanned = scanWorkspaceTestsForArchitectureIds(dir, new Set(['CMP-DIRECT-1']));
      expect(scanned.has('CMP-DIRECT-1')).toBe(true);

      const graph = buildCodeGraphDocumentSync(dir);
      expect(graph.truncated).toBe(false);
      expect(Object.keys(graph.doc.nodes).length).toBeGreaterThanOrEqual(1);

      const pyRes = extractPolyglotFileSync('src/mod.py', 'import os\ndef run():\n    return 1\n');
      expect(pyRes.imports).toContain('os');

      const verViolations: core.ArchitectureVerificationViolation[] = [];
      const verRes = evaluateArchitectureVerificationEntries(
        [{ id: 'VER-DIRECT-1', kind: 'non-executable', rule: 'Direct check.', rationale: 'Auditable rationale.' }],
        {
          rootDir: dir,
          artifactId: 'CMP-DIRECT-1',
          artifactType: 'component',
          relPath: 'architecture/CMP-DIRECT-1.md',
          featureTagMap: new Map(),
          scannedTestIds: scanned,
          enforceEvidence: false,
          passedTargetIds: new Set(),
          passedCheckAnchors: new Map(),
        },
        verViolations
      );
      expect(verViolations).toEqual([]);
      expect(verRes.nonExecutableChecks).toBe(1);

      const boundViolations: core.ArchitectureVerificationViolation[] = [];
      const boundRes = evaluateComponentBoundaries(
        {
          'implementation-type': 'dll',
          level: 2,
          'architecture-boundaries': { 'source-paths': ['src/a.ts'] },
        },
        'CMP-DIRECT-1',
        'architecture/CMP-DIRECT-1.md',
        () => graph,
        boundViolations
      );
      expect(boundViolations).toEqual([]);
      expect(boundRes.matchedSourceFiles).toBe(1);

      const missingBoundViolations: core.ArchitectureVerificationViolation[] = [];
      evaluateComponentBoundaries(
        { 'implementation-type': 'service', level: 2 },
        'CMP-MISSING-B',
        'architecture/CMP-MISSING-B.md',
        () => graph,
        missingBoundViolations
      );
      expect(missingBoundViolations).toHaveLength(1);

      writeRel(dir, 'architecture/NO-FM.md', '# Missing Frontmatter\n');
      const failItemRes = core.verifyArchitectureCoverage({ rootDir: dir, enforceEvidence: false });
      expect(failItemRes.violations.some((v) => v.code === 'INVALID_FRONTMATTER')).toBe(true);

      const evRes = verifyVerificationEvidenceWithTargets(dir);
      expect(evRes.passedTargetIds.size).toBe(0);
    });
  });
});
