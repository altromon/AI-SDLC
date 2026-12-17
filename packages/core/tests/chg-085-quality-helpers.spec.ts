/**
 * Direct unit tests for CHG-085 extracted helpers across migrate/* and dashboard-graph.ts
 * Cites: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2, FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT, FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES, FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileSystemJailAdapter } from '../src/migrate/fs-jail.js';
import { restoreBackupEntry, TimestampedBackupManagerAdapter } from '../src/migrate/backup-manager.js';
import { formatReportDetails } from '../src/migrate/reporter.js';
import {
  applySpecPlanItem,
  buildRewrittenSpecContent,
  buildSpecMigrationPlanItem,
  checkCaseFoldingCollisions,
  execGitMvWithRetry,
  executePdacV5SpecPlan,
  formatExecError,
  isBlockingSchemaError,
  makeUniqueTmpRel,
  migrateArtifactFrontmatterWithMeta,
  normalizeDerivesFromKey,
  planPdacV5SpecMigration,
  resolveTargetV1Alpha2Type,
  rollbackCompletedRenames,
  stripLegacyD2KeysFromRecord,
  validateMigratedFrontmatterInMemory,
  visitUppercaseSpecEntry,
  walkSpecMarkdownFiles,
} from '../src/migrate/pdac-v5-artifact-migrator.js';
import {
  connectLifecycleRelationships,
  connectReverseRequirementLinks,
  connectStructuredBehaviourRelationships,
  connectVerificationScenarios,
  isSafeGraphId,
  resolveReqNodeType,
  splitTraceList,
} from '../src/reporters/dashboard-graph.js';
import { hasPdacV03ScenarioRefs } from '../src/verifiers/testing-coverage.js';
import { buildGraphElements, MigrationReporter, MigrationService } from '../src/index.js';

describe('CHG-085 Extracted Quality Helpers (migrate & dashboard-graph)', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-085-helpers-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('restoreBackupEntry and BackupManager.restoreBackup restore backed-up files safely', async () => {
    const srcRel = 'specs/product/fr-001.md';
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, srcRel), 'original', 'utf-8');

    const mgr = new TimestampedBackupManagerAdapter();
    const backupDir = await mgr.createBackup(tmpDir, [srcRel]);
    fs.writeFileSync(path.join(tmpDir, srcRel), 'mutated', 'utf-8');
    await mgr.restoreBackup(tmpDir, backupDir);
    expect(fs.readFileSync(path.join(tmpDir, srcRel), 'utf-8')).toBe('original');

    const jail = new FileSystemJailAdapter(tmpDir);
    restoreBackupEntry(backupDir, jail, 'specs/product/nonexistent.md');
    expect(fs.existsSync(path.join(tmpDir, 'specs/product/nonexistent.md'))).toBe(false);
  });

  it('formatReportDetails and MigrationReporter.formatTerminal format details cleanly', () => {
    expect(formatReportDetails([])).toEqual([]);
    const lines = formatReportDetails([{ file: 'a.md', category: 'spec', status: 'CLEAN_UPDATE', message: 'ok' }]);
    expect(lines[1]).toContain('[CLEAN_UPDATE] a.md - ok');
    const reporter = new MigrationReporter();
    const out = reporter.formatTerminal({
      success: true,
      exitCode: 0,
      lifecycleState: 'MIGRATED-V5',
      summary: { total: 1, upToDate: 0, cleanUpdated: 1, overridesPreserved: 0, conflicts: 0 },
      backupPath: '.backup/m1',
      details: [{ file: 'a.md', category: 'spec', status: 'CLEAN_UPDATE' }],
    });
    expect(out).toContain('MIGRATED-V5');
  });

  it('pdac-v5-artifact-migrator helpers handle types, keys, validation, walking, planning, and rollback', () => {
    expect(resolveTargetV1Alpha2Type({ id: 'QR-1', type: 'requirement' })).toBe('quality-requirement');
    const rec: Record<string, unknown> = { id: 'FR-1', type: 'requirement', 'derives-from': ['UC-1'], version: '1.0.0' };
    expect(normalizeDerivesFromKey(rec)).toBe(true);
    expect(stripLegacyD2KeysFromRecord(rec, 'functional-requirement')).toEqual(['version']);
    expect(isBlockingSchemaError("missing required field 'derived-from'")).toBe(false);
    expect(isBlockingSchemaError('invalid status')).toBe(true);
    expect(() =>
      validateMigratedFrontmatterInMemory({ id: 'FR-1', type: 'functional-requirement', title: 'T', status: 'active' }, 'specs/product/fr-1.md', tmpDir)
    ).not.toThrow();

    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/FR-010-UPPER.md'),
      '---\nid: FR-010-UPPER\ntype: requirement\ntitle: Upper\nstatus: active\ncategory: functional\n---\n# FR\n',
      'utf-8'
    );
    const jail = new FileSystemJailAdapter(tmpDir);
    const walked = walkSpecMarkdownFiles(path.join(tmpDir, 'specs/product'), tmpDir, jail);
    expect(walked).toEqual(['specs/product/FR-010-UPPER.md']);
    const upperList: Array<{ fromRel: string; toRel: string }> = [];
    for (const entry of fs.readdirSync(path.join(tmpDir, 'specs/product'), { withFileTypes: true })) {
      visitUppercaseSpecEntry(entry, path.join(tmpDir, 'specs/product'), tmpDir, jail, upperList);
    }
    expect(upperList).toHaveLength(1);
    expect(makeUniqueTmpRel(tmpDir, 'specs/product/FR-010-UPPER.md')).toContain('__case_tmp_');

    const item = buildSpecMigrationPlanItem('specs/product/FR-010-UPPER.md', jail);
    expect(item).not.toBeNull();
    expect(buildRewrittenSpecContent({ ok: false, data: undefined, body: '' }).needsRewrite).toBe(false);
    const plan = planPdacV5SpecMigration(tmpDir);
    expect(() => checkCaseFoldingCollisions(tmpDir, plan)).not.toThrow();

    const completed: Array<{ fromRel: string; toRel: string }> = [];
    applySpecPlanItem(tmpDir, jail, plan[0], completed);
    expect(completed).toHaveLength(1);
    rollbackCompletedRenames(tmpDir, completed);
    expect(fs.existsSync(path.join(tmpDir, 'specs/product/FR-010-UPPER.md'))).toBe(true);

    const qr = migrateArtifactFrontmatterWithMeta({ id: 'CON-1', type: 'requirement', title: 'C', status: 'active' });
    expect(qr.frontmatter.type).toBe('constraint');
    const res = executePdacV5SpecPlan(tmpDir, plan, false);
    expect(res.migratedCount).toBeGreaterThanOrEqual(1);

    expect(formatExecError(new Error('base'))).toBe('base');
    expect(formatExecError(Object.assign(new Error('cmd failed'), { stderr: Buffer.from('fatal: lock') }))).toBe('cmd failed (fatal: lock)');
    expect(() => execGitMvWithRetry(tmpDir, 'nonexistent-a.md', 'nonexistent-b.md', 1)).toThrow();
  });

  it('MigrationService public helper methods execute safely', async () => {
    const service = new MigrationService();
    expect(service.toRelativePosix(tmpDir, path.join(tmpDir, 'specs/a.md'))).toBe('specs/a.md');
    expect(service.redactHostPath(tmpDir, `err at ${tmpDir}/x`)).toBe('err at ./x');
    expect(service.shouldSkipTransaction(true, { filesToModify: [], filesToBackup: [], details: [], summary: { total: 0, upToDate: 0, cleanUpdated: 0, overridesPreserved: 0, conflicts: 0 } }, [])).toBe(true);
    expect(service.planSpecsSafely(tmpDir).ok).toBe(true);
    expect(service.buildCompletedDetails({ filesToModify: [], filesToBackup: [], details: [], summary: { total: 0, upToDate: 0, cleanUpdated: 0, overridesPreserved: 0, conflicts: 0 } }, [])).toEqual([]);
    const bk = await service.tryCreateBackup(tmpDir, []);
    expect(bk.ok).toBe(true);
    const tx = await service.commitOrRollback(tmpDir, { filesToModify: [], filesToBackup: [], details: [], summary: { total: 0, upToDate: 0, cleanUpdated: 0, overridesPreserved: 0, conflicts: 0 } }, bk.backupPath, []);
    expect(tx.success).toBe(true);
  });

  it('dashboard-graph helpers build nodes and edges cleanly', async () => {
    expect(isSafeGraphId('FR-001')).toBe(true);
    expect(isSafeGraphId('__proto__')).toBe(false);
    expect(resolveReqNodeType('SEC-REQ-1')).toBe('security-requirement');
    expect(resolveReqNodeType('PRIV-REQ-1')).toBe('privacy-requirement');
    expect(resolveReqNodeType('CON-1')).toBe('constraint');
    expect(splitTraceList('A, B, ')).toEqual(['A', 'B']);

    const nodeMap = new Map();
    const edges: Array<{ relation?: string }> = [];
    const addEdge = (e: { relation?: string }) => edges.push(e);
    connectLifecycleRelationships({ id: 'LC-1', type: 'domain-lifecycle', layer: 'product', filePath: 'a.md', frontmatter: { subject: 'TERM-1' } }, nodeMap, addEdge);
    connectStructuredBehaviourRelationships({ id: 'SB-1', type: 'structured-behaviour', layer: 'product', filePath: 'b.md', frontmatter: { illustrates: 'FR-1' } }, nodeMap, addEdge);
    connectVerificationScenarios({ id: 'FR-1', type: 'functional-requirement', layer: 'requirement', filePath: 'c.md', frontmatter: { verification: [{ 'scenario-ref': 'SB-1' }] } }, nodeMap, addEdge);
    connectReverseRequirementLinks('FR-1', ['ABUSE-1'], 'mitigated-by', 'abuse-case', nodeMap, addEdge);
    expect(edges.map((e) => e.relation)).toEqual(['governs-term', 'illustrates', 'verified-by-scenario', 'mitigated-by']);

    const graph = await buildGraphElements(tmpDir);
    expect(Array.isArray(graph.elements)).toBe(true);
    expect(hasPdacV03ScenarioRefs({ type: 'functional-requirement', verification: [{ 'scenario-ref': 'SB-1' }] })).toBe(true);
    expect(hasPdacV03ScenarioRefs({ type: 'requirement' })).toBe(false);
  });
});
