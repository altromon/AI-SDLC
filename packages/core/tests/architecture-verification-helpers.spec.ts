/**
 * Direct Unit Tests for CHG-098 Architecture Verification & Confinement Helpers
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        TSK-098-01, TSK-098-02
 * Tag: @CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @unit @automated @regression
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { SyntaxKind } from 'ts-morph';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getSharedProject } from '../src/verifiers/ast/typescript-ast.js';
import {
  collectCallImports,
  collectImportEquals,
  extractStaticLiteralValue,
  isRequireOrDynamicImportCall,
} from '../src/code-graph/adapters/typescript-graph-adapter.js';
import {
  addResolvedSpecifier,
  buildCodeGraphDocumentSync,
  buildSingleNode,
  extractNodePayload,
  extractTsFileSync,
  isConfinedRegularPath,
  isSupportedSourceName,
  normalizeDrive,
  processConfinedEntry,
  walkConfinedSources,
} from '../src/code-graph/sync-index.js';
import { contentDigestFile } from '../src/pdac/digest.js';
import type { ParsedProductArtifact } from '../src/pdac/validators-baseline.js';
import {
  collectEvidenceBuckets,
  createEmptyTargets,
  indexSingleCrossLayerFile,
  isConfinedCrossLayerFile,
  normalizeDriveForConfinement,
  recordPassedCitationTarget,
  recordPassedOutcome,
  type EvidenceTargetBuckets,
} from '../src/pdac/validators-citations-evidence.js';
import { formatSafeYamlError } from '../src/pdac/yaml-frontmatter.js';
import {
  buildSharedRunContext,
  checkMatchedSourcesAgainstGraph,
  checkMissingBoundaries,
  checkTargetAgainstBoundaryRules,
  collectExecutableIds,
  collectTestFilesForScan,
  enforceGraphBoundaries,
  evaluateExecutableEntry,
  evaluateNonExecutableEntry,
  evaluateParsedArtifactItem,
  evaluateSingleVerificationEntry,
  hasActiveEvidence,
  hasImplicitTestLinkage,
  hasUnsafeRelPathSyntax,
  indexIdsInTestFile,
  isDisallowedTestPath,
  isReferencedTestValid,
  makeFailedAuditItem,
  makeViolation,
  matchSegmentLinear,
  matchSegmentsLinear,
  normalizeDrivePath,
  parseSingleDiscoveredFile,
  parseValidatedBoundaries,
  parseVerificationEntryFields,
  processTestScanEntry,
  validateGlobList,
  validateGlobSegments,
  validateParsedMetadata,
  verifyExplicitTestPaths,
  verifySingleExplicitTestPath,
  walkAncestorsNoSymlink,
  walkArchDir,
  type DiscoveredArchFile,
  type ParsedDiscoveredArtifact,
  type VerificationEvalContext,
} from '../src/verifiers/architecture-verification.js';
import * as schemasMod from '../src/verifiers/schemas.js';
import {
  buildSanitizedFailure,
  checkArchitectureFileConfinement,
  evaluateArchitectureArtifactFile,
  hasSymlinkAncestor,
  isArchitectureArtifactPath,
  validateParsedArchitectureData,
} from '../src/verifiers/schemas.js';
import type { ArchitectureVerificationViolation } from '../src/types/index.js';

function makeTempDir(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFile(root: string, rel: string, content: string): string {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf-8');
  return full;
}

describe('CHG-098 Direct Helper Unit Tests', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = makeTempDir('aisdlc-chg098-helpers-');
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  describe('typescript-graph-adapter helpers', () => {
    it('extractStaticLiteralValue, isRequireOrDynamicImportCall, collectCallImports, and collectImportEquals parse TS AST imports', () => {
      const project = getSharedProject();
      const sf = project.createSourceFile(
        `__chg098_adapter_${Date.now()}.ts`,
        [
          `const a = require('./dep-a');`,
          `const b = import('./dep-b');`,
          `const c = require(\`./dep-c\`);`,
          `const d = require('');`,
          `const e = otherFn('./ignored');`,
          `import eq = require('./dep-eq');`,
        ].join('\n'),
        { overwrite: true }
      );
      try {
        const calls = sf.getDescendantsOfKind(SyntaxKind.CallExpression);
        expect(isRequireOrDynamicImportCall(calls[0])).toBe(true);
        expect(isRequireOrDynamicImportCall(calls[1])).toBe(true);
        expect(isRequireOrDynamicImportCall(calls[4])).toBe(false);

        expect(extractStaticLiteralValue(calls[0].getArguments()[0])).toBe('./dep-a');
        expect(extractStaticLiteralValue(calls[2].getArguments()[0])).toBe('./dep-c');
        expect(extractStaticLiteralValue(calls[3].getArguments()[0])).toBeNull();
        expect(extractStaticLiteralValue(undefined)).toBeNull();

        const callImports = new Set<string>();
        collectCallImports(sf, callImports);
        expect([...callImports].sort()).toEqual(['./dep-a', './dep-b', './dep-c']);

        const eqImports = new Set<string>();
        collectImportEquals(sf, eqImports);
        expect([...eqImports]).toEqual(['./dep-eq']);
      } finally {
        project.removeSourceFile(sf);
      }
    });
  });

  describe('sync-index helpers', () => {
    it('normalizeDrive, isSupportedSourceName, and isConfinedRegularPath validate source paths', () => {
      expect(normalizeDrive(tmpDir)).not.toContain('\\');
      expect(isSupportedSourceName('index.ts')).toBe(true);
      expect(isSupportedSourceName('Service.cs')).toBe(true);
      expect(isSupportedSourceName('.env')).toBe(false);
      expect(isSupportedSourceName('.env.local')).toBe(false);
      expect(isSupportedSourceName('cert.pem')).toBe(false);
      expect(isSupportedSourceName('README.md')).toBe(false);

      const srcFile = writeFile(tmpDir, 'src/a.ts', 'export const x = 1;\n');
      const realRoot = normalizeDrive(fs.realpathSync(tmpDir));
      const prefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`;
      expect(isConfinedRegularPath(prefix, srcFile)).toBe(true);
      expect(isConfinedRegularPath(prefix, path.join(tmpDir, 'missing.ts'))).toBe(false);
    });

    it('processConfinedEntry, walkConfinedSources, extractTsFileSync, extractNodePayload, buildSingleNode, and addResolvedSpecifier build graph nodes', () => {
      writeFile(tmpDir, 'src/a.ts', `import { b } from './b.js';\nimport 'external-pkg';\nexport const a = b;\n`);
      writeFile(tmpDir, 'src/b.ts', `export const b = 42;\n`);
      writeFile(tmpDir, 'src/app.py', `import os\ndef run():\n  return 1\n`);

      const realRoot = normalizeDrive(fs.realpathSync(tmpDir));
      const prefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`;
      const files: string[] = [];
      const state = { truncated: false };
      walkConfinedSources(tmpDir, prefix, tmpDir, files, state);
      expect(state.truncated).toBe(false);
      expect(files).toContain('src/a.ts');
      expect(files).toContain('src/b.ts');

      const entries = fs.readdirSync(path.join(tmpDir, 'src'), { withFileTypes: true });
      const singleFiles: string[] = [];
      processConfinedEntry(tmpDir, prefix, path.join(tmpDir, 'src'), entries[0], singleFiles, { truncated: false });
      expect(singleFiles.length).toBe(1);

      const tsRes = extractTsFileSync('src/a.ts', `export * from './b.js';\nexport const a = 1;\n`);
      expect(tsRes.reexports).toEqual(['./b.js']);
      expect(extractNodePayload('src/a.ts', '.ts', `export const x = 1;`).extractor).toBe('typescript-ast');
      expect(extractNodePayload('src/app.py', '.py', `def run():\n  return 1\n`).extractor).toBe('polyglot-scanner');

      const idsMap = new Map<string, ReadonlySet<string>>();
      const nodeA = buildSingleNode(tmpDir, 'src/a.ts', idsMap);
      expect(nodeA?.language).toBe('typescript');
      expect(buildSingleNode(tmpDir, 'src/missing.ts', idsMap)).toBeNull();

      const built = buildCodeGraphDocumentSync(tmpDir);
      const workspaceSet = new Set<string>();
      const externalSet = new Set<string>();
      addResolvedSpecifier('src/a.ts', './b.js', built.doc, built.context, workspaceSet, externalSet);
      addResolvedSpecifier('src/a.ts', 'external-pkg', built.doc, built.context, workspaceSet, externalSet);
      expect([...workspaceSet]).toEqual(['src/b.ts']);
      expect([...externalSet]).toEqual(['external-pkg']);
    });
  });

  describe('validators-citations-evidence and yaml-frontmatter helpers', () => {
    it('normalizeDriveForConfinement, isConfinedCrossLayerFile, and indexSingleCrossLayerFile index confined architecture artifacts', () => {
      const archFile = writeFile(
        tmpDir,
        'architecture/01_intro.md',
        '---\nid: ARCH-INTRO-H1\ntype: architecture-introduction\nstatus: active\n---\n# Intro\n'
      );
      const realRoot = normalizeDriveForConfinement(fs.realpathSync(tmpDir));
      const prefix = realRoot.endsWith('/') ? realRoot : `${realRoot}/`;

      expect(isConfinedCrossLayerFile(tmpDir, prefix, archFile)).toBe(true);
      expect(isConfinedCrossLayerFile(tmpDir, prefix, path.join(tmpDir, '..', 'outside.md'))).toBe(false);

      const byId = new Map<string, ParsedProductArtifact>();
      indexSingleCrossLayerFile(tmpDir, prefix, archFile, byId);
      expect(byId.get('ARCH-INTRO-H1')?.type).toBe('architecture-introduction');
    });

    it('createEmptyTargets, recordPassedCitationTarget, recordPassedOutcome, and collectEvidenceBuckets track passed anchors and targets', () => {
      const empty = createEmptyTargets();
      expect(empty.passedTargetIds.size).toBe(0);
      expect(empty.passedCheckAnchors.size).toBe(0);

      const buckets: EvidenceTargetBuckets = { passedSbIds: new Set<string>(), ...createEmptyTargets() };
      const sbTarget: ParsedProductArtifact = {
        relFile: 'specs/product/sb-1.md',
        id: 'SB-001',
        type: 'structured-behaviour',
        status: 'active',
        data: {},
        body: '',
      };
      const archPath = writeFile(tmpDir, 'architecture/02_cmp.md', '---\nid: CMP-001\ntype: component\n---\n# Cmp\n');
      const cmpTarget: ParsedProductArtifact = {
        relFile: 'architecture/02_cmp.md',
        id: 'CMP-001',
        type: 'component',
        status: 'active',
        data: {},
        body: '',
      };

      recordPassedCitationTarget({ id: 'SB-001' }, sbTarget, buckets);
      recordPassedCitationTarget({ id: 'CMP-001', anchor: 'VER-001' }, cmpTarget, buckets);
      expect(buckets.passedSbIds.has('SB-001')).toBe(true);
      expect(buckets.passedTargetIds.has('SB-001')).toBe(true);
      expect(buckets.passedCheckAnchors.get('CMP-001')?.has('VER-001')).toBe(true);

      const sbOnly = new Set<string>();
      recordPassedOutcome({ id: 'SB-001' }, sbTarget, sbOnly);
      expect(sbOnly.has('SB-001')).toBe(true);

      const byId = new Map<string, ParsedProductArtifact>([['CMP-001', cmpTarget]]);
      const liveDigest = contentDigestFile(archPath);
      const collected = collectEvidenceBuckets(
        tmpDir,
        'reports/verification-evidence.json',
        {
          results: [
            {
              'test-id': 'T-1',
              outcome: 'passed',
              citations: [{ id: 'CMP-001', digest: liveDigest, anchor: 'VER-001' }],
            },
          ],
        },
        byId
      );
      expect(collected.diags).toEqual([]);
      expect(collected.buckets.passedCheckAnchors.get('CMP-001')?.has('VER-001')).toBe(true);
    });

    it('formatSafeYamlError sanitizes structured and primitive YAML errors', () => {
      expect(formatSafeYamlError({ reason: 'bad indentation', mark: { line: 4 } })).toEqual({
        message: 'YAML parse error: bad indentation',
        line: 5,
      });
      expect(formatSafeYamlError({ mark: { line: 1 } })).toEqual({
        message: 'YAML parse error: malformed syntax',
        line: 2,
      });
      expect(formatSafeYamlError('raw-error')).toEqual({
        message: 'YAML parse error: malformed syntax',
      });
    });
  });

  describe('architecture-verification path, glob, and scan helpers', () => {
    it('normalizeDrivePath, hasUnsafeRelPathSyntax, walkAncestorsNoSymlink, and walkArchDir enforce safe discovery', () => {
      expect(normalizeDrivePath(tmpDir)).not.toContain('\\');
      expect(hasUnsafeRelPathSyntax('')).toBeTruthy();
      expect(hasUnsafeRelPathSyntax('a\\b.ts')).toBeTruthy();
      expect(hasUnsafeRelPathSyntax('/etc/passwd')).toBeTruthy();
      expect(hasUnsafeRelPathSyntax('../escape.md')).toBeTruthy();
      expect(hasUnsafeRelPathSyntax('.git/config')).toBeTruthy();
      expect(hasUnsafeRelPathSyntax('tests/ok.spec.ts')).toBeNull();

      writeFile(tmpDir, 'architecture/01_intro.md', '# Intro\n');
      writeFile(tmpDir, 'architecture/templates/skip.md', '# Skip\n');
      writeFile(tmpDir, 'architecture/foo.template.md', '# Skip\n');

      const walked = walkAncestorsNoSymlink(tmpDir, 'architecture/01_intro.md');
      expect(walked.ok).toBe(true);
      expect(walkAncestorsNoSymlink(tmpDir, 'architecture/missing.md').ok).toBe(false);

      const discovered: DiscoveredArchFile[] = [];
      walkArchDir(tmpDir, path.join(tmpDir, 'architecture'), discovered);
      expect(discovered.map((d) => d.relPath)).toEqual(['architecture/01_intro.md']);
    });

    it('validateGlobSegments, matchSegmentLinear, and matchSegmentsLinear match globs linearly', () => {
      expect(validateGlobSegments(['packages', '**', 'src', '*.ts'])).toBeNull();
      expect(validateGlobSegments(['**', 'a', '**', 'b', '**'])).toContain('globstar');
      expect(validateGlobSegments(['a*b*c*d*e*f'])).toContain('wildcards');

      expect(matchSegmentLinear('foo-*.spec.ts', 'foo-bar.spec.ts')).toBe(true);
      expect(matchSegmentLinear('foo-?.ts', 'foo-1.ts')).toBe(true);
      expect(matchSegmentLinear('foo-*.ts', 'bar.ts')).toBe(false);

      expect(matchSegmentsLinear(['packages', '**', '*.ts'], ['packages', 'core', 'src', 'a.ts'])).toBe(true);
      expect(matchSegmentsLinear(['packages', 'core', '*.ts'], ['packages', 'cli', 'a.ts'])).toBe(false);
    });

    it('isDisallowedTestPath, processTestScanEntry, collectTestFilesForScan, and indexIdsInTestFile index test references', () => {
      expect(isDisallowedTestPath('architecture/foo.spec.ts')).toBe(true);
      expect(isDisallowedTestPath('specs/product/foo.spec.ts')).toBe(true);
      expect(isDisallowedTestPath('tests/foo.spec.ts')).toBe(false);

      writeFile(tmpDir, 'tests/arch-check.spec.ts', '// verifies CMP-001 and VER-001\n');
      const foundTests: string[] = [];
      collectTestFilesForScan(tmpDir, tmpDir, undefined, foundTests);
      expect(foundTests).toEqual(['tests/arch-check.spec.ts']);

      const entry = fs.readdirSync(path.join(tmpDir, 'tests'), { withFileTypes: true })[0];
      const directOut: string[] = [];
      processTestScanEntry(tmpDir, path.join(tmpDir, 'tests'), entry, undefined, directOut);
      expect(directOut).toEqual(['tests/arch-check.spec.ts']);

      const matches = new Map<string, string[]>();
      indexIdsInTestFile(tmpDir, 'tests/arch-check.spec.ts', new Set(['CMP-001', 'VER-001', 'OTHER']), matches);
      expect(matches.get('CMP-001')).toEqual(['tests/arch-check.spec.ts']);
      expect(matches.get('VER-001')).toEqual(['tests/arch-check.spec.ts']);
      expect(matches.has('OTHER')).toBe(false);
    });
  });

  describe('architecture-verification entry, boundary, and run helpers', () => {
    it('makeViolation, isReferencedTestValid, verifySingleExplicitTestPath, verifyExplicitTestPaths, hasImplicitTestLinkage, and hasActiveEvidence evaluate verification links', () => {
      const testFull = writeFile(tmpDir, 'tests/cmp.spec.ts', 'expect("VER-1").toBeTruthy();\n');
      const v = makeViolation('MISSING_TEST_LINKAGE', 'CMP-1', 'component', 'architecture/cmp.md', 'verification', 'missing', { checkId: 'VER-1' });
      expect(v.code).toBe('MISSING_TEST_LINKAGE');

      const ctx: VerificationEvalContext = {
        rootDir: tmpDir,
        artifactId: 'CMP-1',
        artifactType: 'component',
        relPath: 'architecture/cmp.md',
        workspaceTestMatches: new Map([['VER-2', ['tests/implicit.spec.ts']]]),
        evidence: {
          diagnostics: [],
          passedTargetIds: new Set<string>(),
          passedCheckAnchors: new Map([['CMP-1', new Set(['VER-1'])]]),
        },
        enforceEvidence: true,
      };

      const violations: ArchitectureVerificationViolation[] = [];
      expect(isReferencedTestValid('tests/cmp.spec.ts', testFull, 'VER-1', ctx, violations)).toBe(true);
      expect(verifySingleExplicitTestPath('tests/cmp.spec.ts', 'VER-1', ctx, violations)).toBe(true);
      expect(verifySingleExplicitTestPath(123, 'VER-1', ctx, violations)).toBe(false);
      expect(verifyExplicitTestPaths(['tests/cmp.spec.ts'], 'VER-1', ctx, violations)).toBe(true);
      expect(verifyExplicitTestPaths([], 'VER-1', ctx, violations)).toBe(false);

      expect(hasImplicitTestLinkage('VER-2', ctx)).toBe(true);
      expect(hasImplicitTestLinkage('VER-MISSING', ctx)).toBe(false);
      expect(hasActiveEvidence('VER-1', ctx)).toBe(true);
      expect(hasActiveEvidence('VER-MISSING', ctx)).toBe(false);
    });

    it('parseVerificationEntryFields, evaluateExecutableEntry, evaluateNonExecutableEntry, and evaluateSingleVerificationEntry classify checks', () => {
      writeFile(tmpDir, 'tests/exec.spec.ts', '// VER-EXEC\n');
      const ctx: VerificationEvalContext = {
        rootDir: tmpDir,
        artifactId: 'CMP-1',
        artifactType: 'component',
        relPath: 'architecture/cmp.md',
        workspaceTestMatches: new Map([['VER-EXEC', ['tests/exec.spec.ts']]]),
        evidence: null,
        enforceEvidence: false,
      };

      expect(parseVerificationEntryFields(null, 0)).toBeNull();
      expect(parseVerificationEntryFields({ id: 'VER-EXEC', kind: 'contract-test', rule: 'Check API' }, 0)?.checkId).toBe('VER-EXEC');

      const violations: ArchitectureVerificationViolation[] = [];
      const counts = { executable: 0, verified: 0, nonExecutable: 0 };
      evaluateExecutableEntry({ id: 'VER-EXEC', kind: 'contract-test', rule: 'Check API' }, 'VER-EXEC', ctx, violations, counts);
      evaluateNonExecutableEntry({ id: 'VER-NE', kind: 'non-executable', rule: 'Narrative', rationale: 'Doc only' }, 'VER-NE', 1, ctx, violations, counts);
      evaluateSingleVerificationEntry({ id: 'VER-BAD', kind: 'non-executable', rule: 'Narrative', rationale: '   ' }, 2, ctx, violations, counts);

      expect(counts.executable).toBe(1);
      expect(counts.verified).toBe(1);
      expect(counts.nonExecutable).toBe(2);
      expect(violations.some((item) => item.code === 'MISSING_NON_EXECUTABLE_RATIONALE')).toBe(true);
    });

    it('validateGlobList, checkTargetAgainstBoundaryRules, parseValidatedBoundaries, checkMatchedSourcesAgainstGraph, enforceGraphBoundaries, and checkMissingBoundaries enforce component boundaries', () => {
      writeFile(tmpDir, 'src/core/a.ts', `import { bad } from '../forbidden/b.js';\nexport const a = bad;\n`);
      writeFile(tmpDir, 'src/forbidden/b.ts', `export const bad = 1;\n`);
      const graph = buildCodeGraphDocumentSync(tmpDir);

      const violations: ArchitectureVerificationViolation[] = [];
      expect(validateGlobList(['src/core/**'], 'source-paths', 'CMP-1', 'component', 'architecture/cmp.md', violations)).toEqual(['src/core/**']);
      expect(validateGlobList('not-array', 'source-paths', 'CMP-1', 'component', 'architecture/cmp.md', violations)).toBeNull();

      const parsed = parseValidatedBoundaries(
        { 'source-paths': ['src/core/**'], 'allowed-dependencies': ['src/allowed/**'], 'forbidden-dependencies': ['src/forbidden/**'] },
        'CMP-1',
        'architecture/cmp.md',
        violations
      );
      expect(parsed).not.toBeNull();

      const ruleViolations: ArchitectureVerificationViolation[] = [];
      checkTargetAgainstBoundaryRules(
        'src/core/a.ts',
        'src/forbidden/b.ts',
        true,
        new Set(['src/core/a.ts']),
        parsed!.allowedDeps,
        parsed!.forbiddenDeps,
        { artifactId: 'CMP-1', artifactType: 'component', relPath: 'architecture/cmp.md' },
        ruleViolations
      );
      expect(ruleViolations.map((v) => v.code)).toContain('FORBIDDEN_DEPENDENCY_IMPORT');
      expect(ruleViolations.map((v) => v.code)).toContain('DISALLOWED_DEPENDENCY_IMPORT');

      const matchedViolations: ArchitectureVerificationViolation[] = [];
      checkMatchedSourcesAgainstGraph(
        ['src/core/a.ts'],
        parsed!,
        graph,
        { artifactId: 'CMP-1', artifactType: 'component', relPath: 'architecture/cmp.md' },
        matchedViolations
      );
      expect(matchedViolations.length).toBeGreaterThan(0);

      const enforceViolations: ArchitectureVerificationViolation[] = [];
      const enforced = enforceGraphBoundaries(parsed!, 'CMP-1', 'architecture/cmp.md', graph, enforceViolations);
      expect(enforced.matchedSourceFiles).toBe(1);
      expect(enforced.boundaryRulesChecked).toBe(3);

      const missingViolations: ArchitectureVerificationViolation[] = [];
      checkMissingBoundaries('service', 'CMP-1', 'architecture/cmp.md', missingViolations);
      expect(missingViolations[0]?.code).toBe('INVALID_VERIFICATION_CONTRACT');
    });

    it('makeFailedAuditItem, collectExecutableIds, validateParsedMetadata, parseSingleDiscoveredFile, buildSharedRunContext (and getGraph), and evaluateParsedArtifactItem run full artifact audit', () => {
      const failed = makeFailedAuditItem('architecture/bad.md', 'INVALID_FRONTMATTER', 'broken');
      expect(failed.status).toBe('FAILED');

      const artPath = writeFile(
        tmpDir,
        'architecture/01_intro.md',
        '---\nid: ARCH-INTRO-1\ntype: architecture-introduction\nverification:\n  - id: VER-INTRO-1\n    kind: non-executable\n    rule: Narrative\n    rationale: Non-runtime intro\n---\n# Intro\n'
      );
      writeFile(tmpDir, 'src/index.ts', 'export const ok = true;\n');

      const metaOk = validateParsedMetadata('architecture/01_intro.md', { id: 'ARCH-INTRO-1', type: 'architecture-introduction' });
      expect(metaOk.parsed?.id).toBe('ARCH-INTRO-1');
      expect(validateParsedMetadata('architecture/bad.md', { id: 'BAD', type: 'invalid-type' }).failedItem?.status).toBe('FAILED');

      const parsedFile = parseSingleDiscoveredFile(tmpDir, { relPath: 'architecture/01_intro.md', fullPath: artPath });
      expect(parsedFile.parsed?.id).toBe('ARCH-INTRO-1');

      const parsedList: ParsedDiscoveredArtifact[] = [parsedFile.parsed!];
      const execIds = collectExecutableIds(parsedList);
      expect(execIds.ids.has('ARCH-INTRO-1')).toBe(true);
      expect(execIds.hasExecutable).toBe(false);

      const runCtx = buildSharedRunContext(tmpDir, parsedList, { rootDir: tmpDir, enforceEvidence: false });
      const graph1 = runCtx.getGraph();
      const graph2 = runCtx.getGraph();
      expect(graph1).toBe(graph2);
      expect(Object.keys(graph1.doc.nodes)).toContain('src/index.ts');

      const evaluated = evaluateParsedArtifactItem(parsedFile.parsed!, runCtx);
      expect(evaluated.status).toBe('COMPLIANT');
      expect(evaluated.nonExecutableChecks).toBe(1);
    });
  });

  describe('verifiers/schemas architecture helpers', () => {
    it('isArchitectureArtifactPath, normalizeDrivePath, hasSymlinkAncestor, checkArchitectureFileConfinement, buildSanitizedFailure, validateParsedArchitectureData, and evaluateArchitectureArtifactFile validate architecture schemas', () => {
      expect(isArchitectureArtifactPath('architecture/01_intro.md')).toBe(true);
      expect(isArchitectureArtifactPath('architecture/templates/01_intro.md')).toBe(false);
      expect(isArchitectureArtifactPath('architecture/01_intro.template.md')).toBe(false);
      expect(isArchitectureArtifactPath('specs/product/fr.md')).toBe(false);

      expect(schemasMod.normalizeDrivePath(tmpDir)).not.toContain('\\');

      const archFile = writeFile(
        tmpDir,
        'architecture/01_intro.md',
        '---\nid: ARCH-INTRO-SCH\ntype: architecture-introduction\ntitle: Schema Intro\nstatus: approved\nversion: 1.0.0\narc42-section: 1\nnaf-perspective: Enterprise & Capability\ncites-product-actors: [ACT-HUMAN-ENGINEER]\ncites-quality-goals: [QR-001]\ncites-journeys: [JRN-001]\nverification:\n  - id: VER-SCH-1\n    kind: non-executable\n    rule: Narrative\n    rationale: Non-runtime intro\n---\n# Intro\n'
      );

      expect(hasSymlinkAncestor(tmpDir, 'architecture/01_intro.md')).toBe(false);
      expect(checkArchitectureFileConfinement(tmpDir, archFile, 'architecture/01_intro.md')).toBeNull();

      const sanitized = buildSanitizedFailure('architecture/bad.md', 'Sanitized error');
      expect(sanitized.result.valid).toBe(false);
      expect(sanitized.violations[0]?.message).toBe('Sanitized error');

      const invalidData = validateParsedArchitectureData({ id: 'BAD-1', type: 'adr' }, 'architecture/bad.md', tmpDir);
      expect(invalidData.result.valid).toBe(false);

      const evaluated = evaluateArchitectureArtifactFile(archFile, 'architecture/01_intro.md', tmpDir);
      expect(evaluated.result.valid).toBe(true);
      expect(evaluated.violations).toEqual([]);
    });
  });
});
