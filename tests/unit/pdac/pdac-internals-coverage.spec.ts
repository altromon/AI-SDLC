/**
 * 1:1 Direct Unit Tests for PDaC v0.3 & Migration Internal Helpers
 * Cites: FR-083-01, FR-083-02, FR-083-03, FR-083-04, FR-083-05
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as integration from '../../../packages/core/src/adapters/sdd/integration.js';
import * as fsJail from '../../../packages/core/src/migrate/fs-jail.js';
import * as migrator from '../../../packages/core/src/migrate/pdac-v5-artifact-migrator.js';
import * as bilingual from '../../../packages/core/src/pdac/bilingual-sections.js';
import * as registry from '../../../packages/core/src/pdac/schema-registry.js';
import * as ratchet from '../../../packages/core/src/pdac/v5-ratchet.js';
import * as policy from '../../../packages/core/src/pdac/validators-aisdlc-policy.js';
import * as baseline from '../../../packages/core/src/pdac/validators-baseline.js';
import * as changesCfg from '../../../packages/core/src/pdac/validators-changes-config.js';
import * as citEv from '../../../packages/core/src/pdac/validators-citations-evidence.js';
import * as yamlFm from '../../../packages/core/src/pdac/yaml-frontmatter.js';
import * as dashboardGraph from '../../../packages/core/src/reporters/dashboard-graph.js';
import * as traceability from '../../../packages/core/src/verifiers/traceability.js';
import * as pdacGraph from '../../../packages/core/src/verifiers/pdac-graph.js';
import * as schemas from '../../../packages/core/src/verifiers/schemas.js';

describe('PDaC v0.3 & Migration 1:1 Internal Helpers', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-int-cov-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('covers integration, fs-jail, migrator, pdac-graph, and schemas internal helpers', () => {
    expect(integration.isClosedV1Alpha2Artifact({ type: 'actor' })).toBe(true);
    expect(() => fsJail.assertNoGitSegment(tmpDir, path.join(tmpDir, '.git', 'config'))).toThrow();

    expect(migrator.isGitTracked(tmpDir, 'missing.md')).toBe(false);
    expect(migrator.collectUppercaseSpecFiles(tmpDir, tmpDir)).toEqual([]);
    const f1 = path.join(tmpDir, 'A.md');
    const f2 = path.join(tmpDir, 'a.md');
    fs.writeFileSync(f1, 'x', 'utf8');
    migrator.twoStepFsRename(f1, f2);
    expect(fs.existsSync(f2)).toBe(true);
    expect(typeof migrator.twoStepGitMv).toBe('function');

    expect(pdacGraph.checkReciteBranchGuard(tmpDir).allowed).toBe(false);
    expect(pdacGraph.resolveJailedReciteTarget(tmpDir, 'specs/product')).toContain('specs');
    expect(dashboardGraph.resolveJourneyPersona({ 'primary-actor': 'ACT-1' })).toBe('ACT-1');
    expect(dashboardGraph.resolveJourneyUseCases({ steps: [{ 'use-case': 'UC-1' }] })).toEqual(['UC-1']);
    expect(dashboardGraph.resolveBcComponentIds({ id: 'BC-1', type: 'bounded-context', title: 'B', layer: 'product', filePath: 'bc.md', content: 'CMP-CORE', frontmatter: {} })).toEqual(['CMP-CORE']);
    expect(traceability.extractVerificationScenarioRefs({ verification: [{ 'scenario-ref': 'SB-1' }] })).toEqual(['SB-1']);
    schemas.ensureCommonSchemaRegistered(process.cwd());
  });

  it('covers bilingual-sections, schema-registry, v5-ratchet, and yaml-frontmatter helpers', () => {
    expect(bilingual.extractLevel2Headings('## Req\nok\n## Rat\nok\n')).toEqual(['Req', 'Rat']);
    expect(bilingual.isOrderedSubsequence(['Req', 'Rat'], ['Req', 'Rat'])).toBe(true);
    expect(bilingual.checkSbClausePrefixes('GIVEN x', 'sb.md').length).toBeGreaterThan(0);

    expect(registry.loadSchemaJson('schemas/product/actor.schema.json', process.cwd())).not.toBeNull();
    expect(registry.formatRegistryError({ keyword: 'required', instancePath: '', schemaPath: '', params: { missingProperty: 'id' } }).message).toContain('id');
    const ajv = registry.createAjvWithCommon(process.cwd());
    const compiled = new Map();
    expect(registry.compileValidatorForKind(ajv, compiled, 'actor', process.cwd())).not.toBeNull();
    expect(registry.validateWithRegistry(ajv, compiled, 'unknown', {}, process.cwd()).valid).toBe(false);

    expect(ratchet.readGitBaseRatchetIds(tmpDir)).toBeNull();
    expect(ratchet.readRatchetExemptions(tmpDir).size).toBe(0);
    expect(ratchet.resolveRatchetPath(tmpDir)).toBeNull();
    expect(ratchet.collectRatchetViolations(['UNKNOWN-ID'], new Set(['OTHER']))).toHaveLength(2);

    expect(yamlFm.makeYamlDiag('a.md', 'err').code).toBe('PRODUCT001');
    expect(yamlFm.advanceQuotedIndex('"a"', 0, '"').closed).toBe(true);
    expect(yamlFm.stripUnquotedCommentAndQuotes('a: "x" # c')).toContain('a:');
    expect(yamlFm.detectStructuralHazards('a: &x 1', 'a.md', 1).length).toBeGreaterThan(0);
    expect(yamlFm.lineIndent('  x: 1')).toBe(2);
    expect(yamlFm.findPoisonedKeys({ a: 1 }, 'a.md')).toEqual([]);
  });

  it('covers validators-aisdlc-policy, validators-baseline, validators-changes-config, and validators-citations-evidence helpers', () => {
    const reg = registry.createPdacSchemaRegistry(process.cwd());
    expect(policy.diag('AISDLC001', 'f.md', 'm').code).toBe('AISDLC001');
    expect(policy.walkMd(tmpDir)).toEqual([]);
    const pDoc = { relFile: 'sb.md', id: 'SB-1', type: 'structured-behaviour', data: { given: ['GIVEN x'] }, body: '## Intent\n[COVERS: NOMINAL]\n' };
    expect(policy.validateSbKeywords(pDoc).length).toBeGreaterThan(0);
    expect(policy.checkStateCounts(pDoc, [{ id: 'S1', initial: true }, { id: 'S2' }, { id: 'S3', terminal: true }], new Set(['S3']))).toEqual([]);
    expect(policy.checkLifecyclePolarity(pDoc, [{ id: 'S1', initial: true }, { id: 'S2' }, { id: 'S3', terminal: true }])).toEqual([]);
    const rev = policy.buildReverseAdjacency([{ from: 'S1', to: 'S2' }]);
    expect(policy.computeTerminalReachable([{ id: 'S2', terminal: true }], rev).has('S1')).toBe(true);
    expect(policy.checkLifecycleDeadlocks({ ...pDoc, data: { transitions: [] } }, [{ id: 'S1' }]).length).toBeGreaterThan(0);
    expect(policy.collectCoveredTokens([pDoc]).has('NOMINAL')).toBe(true);
    expect(policy.validateSingleUcMarkers({ ...pDoc, type: 'use-case', body: '[PRE-1]' }, new Set())).toEqual([]);
    expect(policy.validateUcAndSbMarkers([pDoc])).toEqual([]);
    expect(policy.hasValidScenarioRef([{ 'scenario-ref': 'SB-1' }])).toBe(true);
    expect(policy.validateQrVerificationParity({ ...pDoc, type: 'functional-requirement', data: {} }).length).toBeGreaterThan(0);
    const pFile = path.join(tmpDir, 'sb-1.md');
    fs.writeFileSync(pFile, '---\nid: SB-1\ntype: structured-behaviour\n---\n## Intent\nok\n', 'utf8');
    const extractedDoc = policy.extractPolicyDoc(pFile, tmpDir);
    fs.unlinkSync(pFile);
    expect(extractedDoc?.id).toBe('SB-1');
    expect(policy.evaluatePolicyDoc(pDoc, new Set()).length).toBeGreaterThan(0);

    expect(baseline.diag('PRODUCT001', 'error', 'f.md', 'm').code).toBe('PRODUCT001');
    expect(baseline.walkProductMarkdownFiles(tmpDir)).toEqual([]);
    expect(baseline.checkVerificationIds({ verification: [{ id: 'V1' }, { id: 'V1' }] }, 'f.md').length).toBe(1);
    expect(baseline.checkProductIdPrefix('fr-1.md', 'BAD-1', 'functional-requirement')?.code).toBe('PRODUCT004');
    expect(baseline.checkProductFilename(path.join(tmpDir, 'wrong.md'), 'wrong.md', 'FR-1')?.code).toBe('PRODUCT101');
    const bDiags: Array<{ code: string; severity: 'error' | 'warning'; file: string; message: string }> = [];
    expect(baseline.validateProductMetadata(path.join(tmpDir, 'fr-1.md'), 'fr-1.md', { id: 'FR-1', type: 'functional-requirement', status: 'draft' }, bDiags)?.id).toBe('FR-1');
    expect(baseline.checkSchemaAndBilingual({ id: 'FR-1', type: 'functional-requirement', status: 'draft' }, 'fr-1.md', { id: 'FR-1', type: 'functional-requirement', title: 'T', status: 'draft', 'derived-from': ['UC-1'], verification: [{ scenario: 's' }] }, '## Requirement\na\n## Rationale\nb\n', reg)).toEqual([]);
    const art = { relFile: 'fr-1.md', id: 'FR-1', type: 'functional-requirement', status: 'active', data: { 'derived-from': ['UC-X'] }, body: '' };
    expect(baseline.collectOutgoingRefs(art.data)).toHaveLength(1);
    expect(baseline.checkSingleRef(art, { field: '/derived-from/0', id: 'UC-X' }, new Map()).length).toBe(1);
    expect(baseline.validateReferences([art], new Map()).length).toBe(1);
    expect(baseline.checkTransitionRow(art, { id: 'T1', from: 'A', to: 'B' }, new Set(), new Set(['A', 'B']), new Set())).toEqual([]);
    expect(baseline.collectCoveredTransitionIds('LC-1', []).size).toBe(0);
    expect(baseline.checkActiveLcCoverage(art, new Set(), new Set(), new Set(), [])).toEqual([]);
    expect(baseline.indexLcStates(art, [{ id: 'I', initial: true }]).stateIds.has('I')).toBe(true);
    expect(baseline.validateSingleLifecycle({ ...art, data: { states: [{ id: 'I', initial: true }], transitions: [] } }, [])).toEqual([]);
    expect(baseline.validateLifecyclesAndSb([art], new Map())).toEqual([]);
    expect(baseline.checkOrphanArtifact(art, false, new Set(), new Set()).length).toBe(1);
    expect(baseline.validateGraphWarnings([art]).length).toBe(1);
    fs.writeFileSync(path.join(tmpDir, 'x.md'), '---\nid: X\n---\n', 'utf8');
    expect(baseline.validateSingleProductFile(path.join(tmpDir, 'x.md'), tmpDir, reg, [])).toBeNull();

    expect(changesCfg.diag('PRODUCT020', 'error', 'f.md', 'm').code).toBe('PRODUCT020');
    expect(changesCfg.checkManagedFiles(tmpDir, 'cfg.yaml', {})).toEqual([]);
    expect(changesCfg.validateConfigFile(tmpDir, reg)).toEqual([]);
    expect(changesCfg.collectChangeFiles(tmpDir)).toEqual([]);
    expect(changesCfg.hasOpenQuestionsListItem('## Open Questions\n- Q?\n')).toBe(true);
    expect(changesCfg.hasDanglingActiveRef('FR-1', new Map())).toBe(false);
    expect(changesCfg.checkModifyOrRemoveOp('c.md', 'modify', 'FR-1', 0, new Map(), new Map()).length).toBe(1);
    expect(changesCfg.checkOpTargetFile('c.md', {}, 0)).toEqual([]);
    expect(changesCfg.checkSingleChangeOp('c.md', { op: 'add', id: 'FR-1' }, 0, new Set(), new Map(), new Map())).toEqual([]);
    changesCfg.validateChangeOps('c.md', { operations: [] }, new Map(), new Map(), []);
    changesCfg.checkImpactFlags('c.md', {}, []);
    changesCfg.validateChangeGovernance('c.md', {}, '', []);

    expect(citEv.diag('PRODUCT042', 'f.md', 'm').code).toBe('PRODUCT042');
    expect(citEv.walkFilesByExt(tmpDir, ['.md'])).toHaveLength(1);
    expect(citEv.checkCitationAnchor('s.md', {}, 0, art)).toEqual([]);
    expect(citEv.checkSingleCitation('s.md', { id: 'X', digest: 'bad' }, 0, new Map(), tmpDir).length).toBe(2);
    const targetFile = path.join(tmpDir, 'target.txt');
    fs.writeFileSync(targetFile, 'hello\n', 'utf8');
    expect(citEv.checkCitationDigest('s.md', 'FR-1', '0'.repeat(64), 0, targetFile)).toHaveLength(1);
    expect(citEv.checkSddScope('s.md', {}, 0).length).toBe(1);
    citEv.indexCrossLayerTargets(tmpDir, new Map());
    const sddFile = path.join(tmpDir, 's.md');
    fs.writeFileSync(sddFile, '---\nid: S-1\n---\n', 'utf8');
    expect(citEv.checkSingleSddConsumer(sddFile, tmpDir, new Map()).length).toBe(1);
    citEv.validateSddConsumers(tmpDir, new Map(), []);
    expect(citEv.parseEvidenceFile(path.join(tmpDir, 'x.md'), 'x.md')).toBeNull();
    expect(citEv.checkEvidenceTargetAndTestId('e.json', {}, new Map(), new Set())).toEqual([]);
    expect(citEv.checkSingleEvidence(path.join(tmpDir, 'x.md'), tmpDir, reg, new Map(), new Set()).length).toBe(1);
    citEv.validateVerificationEvidence(tmpDir, reg, new Map(), []);
  });
});
