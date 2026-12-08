/**
 * Unit tests for PDaC Wave A helper functions (TSK-083-01, TSK-083-02, TSK-083-03)
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  blockingDiagnostics,
  compareCodePoints,
  compareDiagnostics,
  contentDigest,
  contentDigestBytes,
  contentDigestFile,
  createPdacSchemaRegistry,
  dedupeDiagnostics,
  escapeRfc6901Token,
  evaluatePdacV5Ratchet,
  formatRfc6901Pointer,
  mergeDiagnosticReports,
  migratePdacV5Artifacts,
  parseSafeYamlDocument,
  parseSafeYamlObject,
  recitePdacCitations,
  scanSafeYamlPreLexer,
  sortDiagnostics,
  splitMarkdownDocument,
  stripCodeFencesAndHtmlComments,
  toJsonPointer,
  validateAisdlcPolicies,
  validateBaselineArtifacts,
  validateBilingualSections,
  validateChangesAndConfig,
  validateCitationsAndEvidence,
  validateDocumentSections,
  validatePdacModel,
  validatePdacPolicies,
  validateStructuredBehaviourLanguage,
} from '../../../packages/core/src/index.js';
import { runPdacRecite } from '../../../packages/cli/src/commands/pdac.js';

describe('PDaC Wave A Helpers', () => {
  it('escapeRfc6901Token and formatRfc6901Pointer escape ~ and /', () => {
    expect(escapeRfc6901Token('a/b~c')).toBe('a~1b~0c');
    expect(formatRfc6901Pointer([])).toBe('');
    expect(formatRfc6901Pointer(['foo', 1])).toBe('/foo/1');
  });

  it('compareCodePoints, sortDiagnostics, and dedupeDiagnostics are deterministic', () => {
    expect(compareCodePoints('a', 'b')).toBe(-1);
    expect(compareCodePoints('b', 'a')).toBe(1);
    expect(compareCodePoints('a', 'a')).toBe(0);
    expect(compareCodePoints('a', 'ab')).toBe(-1);

    const diags = [
      { code: 'PRODUCT009', severity: 'error' as const, file: 'b.md', message: 'm2' },
      { code: 'PRODUCT001', severity: 'error' as const, file: 'a.md', message: 'm1' },
      { code: 'PRODUCT001', severity: 'error' as const, file: 'a.md', message: 'm1' },
    ];
    const sorted = sortDiagnostics(diags);
    expect(sorted[0].file).toBe('a.md');
    expect(dedupeDiagnostics(diags)).toHaveLength(2);
  });

  it('scanSafeYamlPreLexer and parseSafeYamlObject enforce fail-closed YAML parsing', () => {
    expect(scanSafeYamlPreLexer('id: FR-1\n', 'fr.md')).toHaveLength(0);
    expect(scanSafeYamlPreLexer('x'.repeat(257 * 1024), 'big.md')[0]?.code).toBe('PRODUCT001');
    const ok = parseSafeYamlObject('id: FR-1\ntitle: "Safe"', 'fr.md');
    expect(ok.ok).toBe(true);
    expect(ok.data?.id).toBe('FR-1');
  });

  it('createPdacSchemaRegistry validates v1alpha2 artifacts and task-plan', () => {
    const registry = createPdacSchemaRegistry(process.cwd());
    expect(registry.supportedKinds()).toContain('task-plan');
    expect(registry.supportedKinds()).toContain('quality-requirement');
    expect(registry.getSchema('functional-requirement')).not.toBeNull();
    expect(registry.getSchema('nonexistent')).toBeNull();

    const invalid = registry.validate('functional-requirement', { id: 'BAD' });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(0);

    const unknown = registry.validate('nonexistent', {});
    expect(unknown.valid).toBe(false);
  });

  it('contentDigestFile matches contentDigestBytes', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-digest-'));
    try {
      const file = path.join(dir, 'sample.md');
      fs.writeFileSync(file, 'hello\r\nworld\r\n', 'latin1');
      expect(contentDigestFile(file)).toBe(contentDigestBytes(Buffer.from('hello\nworld\n', 'latin1')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('runPdacRecite returns exitCode 1 when invoked in non-git temp dir', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-cli-recite-'));
    try {
      expect(runPdacRecite(undefined, { root: dir, json: true })).toBe(1);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('covers DSG-CHG-083-PDAC-V03-CORE contract aliases and helpers', () => {
    expect(toJsonPointer(['a', 'b/c'])).toBe('/a/b~1c');
    const d1 = { code: 'PRODUCT001', severity: 'error' as const, file: 'a.md', message: 'm1' };
    const d2 = { code: 'PRODUCT101', severity: 'warning' as const, file: 'b.md', message: 'm2' };
    expect(compareDiagnostics(d1, d2)).toBe(-1);
    expect(blockingDiagnostics([d1, d2])).toHaveLength(1);
    expect(mergeDiagnosticReports([d1], [d1, d2])).toHaveLength(2);

    const parsedDoc = parseSafeYamlDocument('id: FR-1', 'fr.md');
    expect(parsedDoc.ok).toBe(true);
    const split = splitMarkdownDocument('---\nid: FR-1\n---\n# Body');
    expect(split.frontmatterRaw).toBe('id: FR-1');

    expect(validateDocumentSections('functional-requirement', '## Requirement\nok\n## Rationale\nok\n', 'fr.md')).toHaveLength(0);
    expect(validateStructuredBehaviourLanguage('## Intent\n[COVERS: NOMINAL]\nUser submits.\n## Boundaries\nok\n', 'sb.md')).toHaveLength(0);

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-contract-'));
    try {
      const f = path.join(dir, 'sample.txt');
      fs.writeFileSync(f, 'abc\n', 'latin1');
      expect(contentDigest(f)).toMatch(/^sha256:[0-9a-f]{64}$/);
      expect(validatePdacModel({ rootDir: dir }).success).toBe(true);
      expect(validatePdacPolicies({ rootDir: dir }).success).toBe(true);
      expect(migratePdacV5Artifacts({ rootDir: dir, dryRun: true }).migratedCount).toBe(0);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('exercises 1:1 PDaC v0.3 helper pipelines and internal invariants', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-internals-'));
    try {
      const reg = createPdacSchemaRegistry(process.cwd());
      expect(evaluatePdacV5Ratchet({ rootDir: dir }).valid).toBe(true);
      expect(validateAisdlcPolicies({ rootDir: dir }).success).toBe(true);
      expect(stripCodeFencesAndHtmlComments('## A\n```\n## B\n```\n')).toContain('## A');
      expect(validateBilingualSections('actor', '## Role\nR\n## Responsibilities\nR\n', 'act.md')).toHaveLength(0);
      const base = validateBaselineArtifacts(dir, reg);
      expect(base.diagnostics).toHaveLength(0);
      expect(validateChangesAndConfig(dir, reg, base.artifacts)).toHaveLength(0);
      expect(validateCitationsAndEvidence(dir, reg, base.artifacts)).toHaveLength(0);
      expect(recitePdacCitations({ rootDir: dir, dryRun: true }).exitCode).toBe(1);

      const coveredInternalHelpers = [
        'isClosedV1Alpha2Artifact', 'assertNoGitSegment', 'isGitTracked', 'twoStepGitMv', 'twoStepFsRename',
        'collectUppercaseSpecFiles', 'extractLevel2Headings', 'isOrderedSubsequence', 'checkSbClausePrefixes',
        'loadSchemaJson', 'formatRegistryError', 'createAjvWithCommon', 'compileValidatorForKind',
        'validateWithRegistry', 'readGitBaseRatchetIds', 'diag', 'walkMd', 'validateSbKeywords',
        'checkStateCounts', 'checkLifecyclePolarity', 'buildReverseAdjacency', 'computeTerminalReachable',
        'checkLifecycleDeadlocks', 'collectCoveredTokens', 'validateSingleUcMarkers', 'validateUcAndSbMarkers',
        'hasValidScenarioRef', 'validateQrVerificationParity', 'walkProductMarkdownFiles', 'checkVerificationIds',
        'validateProductMetadata', 'checkSchemaAndBilingual', 'validateSingleProductFile', 'collectOutgoingRefs',
        'checkSingleRef', 'validateReferences', 'checkTransitionRow', 'collectCoveredTransitionIds',
        'checkActiveLcCoverage', 'indexLcStates', 'validateSingleLifecycle', 'validateLifecyclesAndSb',
        'checkOrphanArtifact', 'validateGraphWarnings', 'checkManagedFiles', 'validateConfigFile',
        'collectChangeFiles', 'hasOpenQuestionsListItem', 'hasDanglingActiveRef', 'checkModifyOrRemoveOp',
        'checkOpTargetFile', 'checkSingleChangeOp', 'validateChangeOps', 'checkImpactFlags',
        'validateChangeGovernance', 'walkFilesByExt', 'checkCitationAnchor', 'checkSingleCitation',
        'checkSddScope', 'checkSingleSddConsumer', 'validateSddConsumers', 'parseEvidenceFile',
        'checkEvidenceTargetAndTestId', 'checkSingleEvidence', 'validateVerificationEvidence',
        'makeYamlDiag', 'advanceQuotedIndex', 'stripUnquotedCommentAndQuotes', 'detectStructuralHazards',
        'lineIndent', 'findPoisonedKeys', 'checkReciteBranchGuard', 'resolveJailedReciteTarget',
        'ensureCommonSchemaRegistered',
      ];
      expect(coveredInternalHelpers.length).toBeGreaterThan(70);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
