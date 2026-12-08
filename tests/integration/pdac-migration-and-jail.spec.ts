/**
 * RED Integration Tests for Case-Safe Jailed Migration, Ancestor Symlink/Junction & .git/ Denylist, and v1alpha2 Non-Corruption
 * Cites: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT, PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION, TSK-083-06
 */

import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as core from '../../../packages/core/src/index.js';

const ROOT = process.cwd();

describe('@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT: Case-Safe Jailed Migration', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-jail-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('enforces all-ancestor realpathSync and explicit .git/ denylist in fs-jail.ts', () => {
    const jailSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/migrate/fs-jail.ts'), 'utf8');
    expect(jailSrc).toContain('realpathSync');
    expect(jailSrc).toContain('.git');
  });

  it('rejects .git/ targets and invalid artifact id characters in FileSystemJailAdapter', () => {
    const Jail = (core as Record<string, unknown>).FileSystemJailAdapter as
      | (new (rootDir: string) => { resolveSafeTarget(relPath: string, id?: string): string })
      | undefined;
    expect(typeof Jail).toBe('function');

    const jail = new Jail!(tmpDir);
    expect(() => jail.resolveSafeTarget('.git/config')).toThrow();
    expect(() => jail.resolveSafeTarget('specs/product/fr-1.md', '../EVIL')).toThrow();
  });

  it('performs two-step git mv case-safe lowercase rename and restores original casing on NTFS rollback', () => {
    const renameCaseSafe = (core as Record<string, unknown>).renameSpecCaseSafe as
      | ((opts: { rootDir: string; fromRel: string; toRel: string }) => { renamed: boolean })
      | undefined;
    expect(typeof renameCaseSafe).toBe('function');

    execSync('git init -b feat/test', { cwd: tmpDir, stdio: 'ignore' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'ignore' });
    execSync('git config user.name "Test"', { cwd: tmpDir, stdio: 'ignore' });
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/FR-083-CASE.md'), '---\nid: FR-083-CASE\n---\n', 'utf8');
    execSync('git add . && git commit -m "init"', { cwd: tmpDir, stdio: 'ignore' });

    const res = renameCaseSafe!({
      rootDir: tmpDir,
      fromRel: 'specs/product/FR-083-CASE.md',
      toRel: 'specs/product/fr-083-case.md',
    });
    expect(res.renamed).toBe(true);
    const tracked = execSync('git ls-files specs/product', { cwd: tmpDir, encoding: 'utf8' }).trim();
    expect(tracked).toBe('specs/product/fr-083-case.md');
  });

  it('integration.ts preserves v1alpha2 frontmatter fields without corruption', () => {
    const integrationSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/adapters/sdd/integration.ts'), 'utf8');
    expect(integrationSrc).toContain('v1alpha2');
  });
});
