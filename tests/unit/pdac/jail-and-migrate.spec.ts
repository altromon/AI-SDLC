/**
 * Unit tests for TSK-083-06: FileSystemJailAdapter, renameSpecCaseSafe, and v1alpha2 integration non-corruption
 */

import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileSystemJailAdapter, migrateArtifactToV1Alpha2Frontmatter, renameSpecCaseSafe } from '../../../packages/core/src/index.js';

describe('TSK-083-06: Case-Safe Jailed Migration & v1alpha2 Non-Corruption', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-jail-unit-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('rejects .git/ targets and invalid artifact id characters in FileSystemJailAdapter', () => {
    const jail = new FileSystemJailAdapter(tmpDir);
    expect(() => jail.resolveSafeTarget('.git/config')).toThrow();
    expect(() => jail.resolveSafeTarget('specs/product/fr-1.md', '../EVIL')).toThrow();
    expect(jail.resolveSafeTarget('specs/product/fr-1.md', 'FR-1')).toContain('fr-1.md');
  });

  it('performs two-step git mv case-safe lowercase rename', () => {
    execSync('git init -b feat/test', { cwd: tmpDir, stdio: 'ignore' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'ignore' });
    execSync('git config user.name "Test"', { cwd: tmpDir, stdio: 'ignore' });
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/FR-083-CASE.md'), '---\nid: FR-083-CASE\n---\n', 'utf8');
    execSync('git add . && git commit -m "init"', { cwd: tmpDir, stdio: 'ignore' });

    const res = renameSpecCaseSafe({
      rootDir: tmpDir,
      fromRel: 'specs/product/FR-083-CASE.md',
      toRel: 'specs/product/fr-083-case.md',
    });
    expect(res.renamed).toBe(true);
    const tracked = execSync('git ls-files specs/product', { cwd: tmpDir, encoding: 'utf8' }).trim();
    expect(tracked).toBe('specs/product/fr-083-case.md');
  });

  it('migrateArtifactToV1Alpha2Frontmatter strips legacy version and schema-version', () => {
    const migrated = migrateArtifactToV1Alpha2Frontmatter({
      id: 'FR-1',
      type: 'functional-requirement',
      version: '1.0.0',
      'schema-version': '1.0',
      'derives-from': ['UC-1'],
    });
    expect(migrated.version).toBeUndefined();
    expect(migrated['schema-version']).toBeUndefined();
    expect(migrated['derived-from']).toEqual(['UC-1']);
  });
});
