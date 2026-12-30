// Architecture Verification: ADR-085-01-SDD-GRAPH-MCP-MIGRATE-V5-AND-AGENTS-SYNC
/**
 * RED Tests for TSK-085-03:
 * Safe aisdlc migrate v5.0.0 Engine (type-aware D2 stripping, symlink confinement,
 * pre-mutation backup, collision-checked two-step rename, rollback, relative POSIX paths)
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  FileSystemJailAdapter,
  migrateArtifactToV1Alpha2Frontmatter,
  MigrationService,
} from '../src/index.js';

describe('CHG-085 TSK-085-03: Safe aisdlc migrate v5.0.0 Engine', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-085-mig-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'specs/security/requirements'), { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('migrateArtifactToV1Alpha2Frontmatter strips full D2 keys on FR-* while preserving version on SEC-REQ-*', () => {
    const frOut = migrateArtifactToV1Alpha2Frontmatter({
      id: 'FR-001',
      type: 'requirement',
      title: 'Legacy FR',
      status: 'active',
      version: '1.0.0',
      'schema-version': '1.0',
      category: 'functional',
      'verifiable-by': 'unit-test',
      'acceptance-format': 'gherkin',
      'cucumber-tags': ['@FR-001'],
      supersedes: null,
      'superseded-by': null,
      'derives-from': ['UC-001'],
    });
    expect(frOut.type).toBe('functional-requirement');
    expect(frOut['derived-from']).toEqual(['UC-001']);
    expect(frOut).not.toHaveProperty('version');
    expect(frOut).not.toHaveProperty('schema-version');
    expect(frOut).not.toHaveProperty('category');
    expect(frOut).not.toHaveProperty('verifiable-by');
    expect(frOut).not.toHaveProperty('acceptance-format');
    expect(frOut).not.toHaveProperty('cucumber-tags');
    expect(frOut).not.toHaveProperty('supersedes');
    expect(frOut).not.toHaveProperty('superseded-by');

    const secOut = migrateArtifactToV1Alpha2Frontmatter({
      id: 'SEC-REQ-001',
      type: 'security-requirement',
      title: 'Sec Req',
      status: 'active',
      version: '1.0.0',
      'schema-version': '1.0',
    });
    expect(secOut.version).toBe('1.0.0');
  });

  it('MigrationService runs backup + v5 spec migration when only specs need migration and emits relative POSIX paths', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/FR-001-LEGACY.md'),
      '---\nid: FR-001-LEGACY\ntype: requirement\ntitle: Legacy\nstatus: active\nversion: 1.0.0\ncategory: functional\n---\n# FR\n',
      'utf-8'
    );

    const service = new MigrationService();
    const res = await service.migrate({ root: tmpDir, force: true, backup: true });
    expect(res.exitCode).toBe(0);
    expect((res as unknown as { lifecycleState?: string }).lifecycleState).toBe('MIGRATED-V5');
    expect(res.backupPath).toBeDefined();
    expect(path.isAbsolute(res.backupPath!)).toBe(false);
    expect(res.backupPath).toMatch(/^\.backup\//);
    expect(fs.existsSync(path.join(tmpDir, 'specs/product/fr-001-legacy.md'))).toBe(true);
  });

  it('aborts with MIGRATION-FAILED and exitCode 2 when backup creation fails without mutating specs', async () => {
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/FR-001.md'),
      '---\nid: FR-001\ntype: requirement\ntitle: Legacy\nstatus: active\n---\n',
      'utf-8'
    );
    fs.writeFileSync(path.join(tmpDir, '.backup'), 'blocking-file', 'utf-8');

    const service = new MigrationService();
    const res = await service.migrate({ root: tmpDir, force: true, backup: true });
    expect(res.exitCode).toBe(2);
    expect((res as unknown as { lifecycleState?: string }).lifecycleState).toBe('MIGRATION-FAILED');
    expect(fs.existsSync(path.join(tmpDir, 'specs/product/FR-001.md'))).toBe(true);
  });

  it('FileSystemJailAdapter rejects .git/ and traversal targets', () => {
    const jail = new FileSystemJailAdapter(tmpDir);
    expect(() => jail.resolveSafeTarget('.git/HEAD')).toThrow();
    expect(() => jail.resolveSafeTarget('../outside.md')).toThrow();
  });
});
