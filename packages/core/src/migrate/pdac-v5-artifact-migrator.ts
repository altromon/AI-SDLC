/**
 * AI-SDLC: Case-Safe Jailed PDaC v5 Artifact Migrator
 * Cites: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET, SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT, TSK-083-06
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { FileSystemJailAdapter } from './fs-jail.js';

export interface CaseSafeRenameOptions {
  rootDir: string;
  fromRel: string;
  toRel: string;
}

export interface CaseSafeRenameResult {
  renamed: boolean;
  fromRel: string;
  toRel: string;
}

export function isGitTracked(rootDir: string, relPath: string): boolean {
  try {
    const out = execFileSync('git', ['ls-files', '--error-unmatch', relPath], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return out.trim().length > 0;
  } catch {
    return false;
  }
}

export function twoStepGitMv(rootDir: string, fromRel: string, toRel: string): void {
  const tmpRel = `${fromRel}.__case_tmp_${Date.now()}__`;
  execFileSync('git', ['mv', fromRel, tmpRel], { cwd: rootDir, stdio: 'ignore' });
  try {
    execFileSync('git', ['mv', tmpRel, toRel], { cwd: rootDir, stdio: 'ignore' });
  } catch (err) {
    try {
      execFileSync('git', ['mv', tmpRel, fromRel], { cwd: rootDir, stdio: 'ignore' });
    } catch {
      // Best-effort rollback
    }
    throw err;
  }
}

export function twoStepFsRename(fromAbs: string, toAbs: string): void {
  const tmpAbs = `${fromAbs}.__case_tmp_${Date.now()}__`;
  fs.renameSync(fromAbs, tmpAbs);
  try {
    fs.renameSync(tmpAbs, toAbs);
  } catch (err) {
    try {
      fs.renameSync(tmpAbs, fromAbs);
    } catch {
      // Best-effort rollback
    }
    throw err;
  }
}

/**
 * Performs a two-step case-safe rename (git mv when tracked, fs.renameSync otherwise)
 * so Windows core.ignorecase=true indexes match lowercase <id.toLowerCase()>.md.
 */
export function renameSpecCaseSafe(opts: CaseSafeRenameOptions): CaseSafeRenameResult {
  const jail = new FileSystemJailAdapter(opts.rootDir);
  const fromAbs = jail.resolveSafeTarget(opts.fromRel);
  const toAbs = jail.resolveSafeTarget(opts.toRel);
  if (opts.fromRel === opts.toRel || !fs.existsSync(fromAbs)) {
    return { renamed: false, fromRel: opts.fromRel, toRel: opts.toRel };
  }

  fs.mkdirSync(path.dirname(toAbs), { recursive: true });
  if (isGitTracked(opts.rootDir, opts.fromRel)) {
    twoStepGitMv(opts.rootDir, opts.fromRel, opts.toRel);
  } else {
    twoStepFsRename(fromAbs, toAbs);
  }
  return { renamed: true, fromRel: opts.fromRel, toRel: opts.toRel };
}

/**
 * Mechanically strips legacy fields (version, schema-version) when migrating to closed v1alpha2 frontmatter.
 */
export function migrateArtifactToV1Alpha2Frontmatter(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...data };
  delete out.version;
  delete out['schema-version'];
  if (out['derives-from'] && !out['derived-from']) {
    out['derived-from'] = out['derives-from'];
    delete out['derives-from'];
  }
  return out;
}

export function collectUppercaseSpecFiles(dir: string, rootDir: string, out: Array<{ fromRel: string; toRel: string }> = []): Array<{ fromRel: string; toRel: string }> {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) collectUppercaseSpecFiles(full, rootDir, out);
    else if (e.name.endsWith('.md') && e.name !== e.name.toLowerCase()) {
      const fromRel = path.relative(rootDir, full).replace(/\\/g, '/');
      const toRel = path.relative(rootDir, path.join(dir, e.name.toLowerCase())).replace(/\\/g, '/');
      out.push({ fromRel, toRel });
    }
  }
  return out;
}

/**
 * Migrates uppercase PDaC spec filenames to lowercase via case-safe rename.
 */
export function migratePdacV5Artifacts(options: { rootDir?: string; dryRun?: boolean } = {}): { migratedCount: number; renamedFiles: string[] } {
  const rootDir = options.rootDir || process.cwd();
  const candidates = ['product', 'security', 'privacy'].flatMap((d) =>
    collectUppercaseSpecFiles(path.join(rootDir, 'specs', d), rootDir)
  );
  const renamedFiles: string[] = [];
  for (const c of candidates) {
    if (!options.dryRun) {
      const res = renameSpecCaseSafe({ rootDir, fromRel: c.fromRel, toRel: c.toRel });
      if (res.renamed) renamedFiles.push(c.toRel);
    } else {
      renamedFiles.push(c.toRel);
    }
  }
  return { migratedCount: renamedFiles.length, renamedFiles };
}
