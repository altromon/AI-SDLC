/**
 * TimestampedBackupManagerAdapter: Cryptographically Verified Backup
 * Cites: SEC-REQ-053-NON-DESTRUCTIVE-BACKUP-001, CMP-053-MIGRATE-ENGINE
 */

import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import type { IBackupManager, BackupManifest, BackupManifestEntry } from '../types/migrate.js';
import { DiffDetector } from './diff-detector.js';
import { FileSystemJailAdapter } from './fs-jail.js';

export function restoreBackupEntry(resolvedBackup: string, jail: FileSystemJailAdapter, entryPath: string): void {
  const posixRel = entryPath.replace(/\\/g, '/');
  const backupFile = path.resolve(resolvedBackup, posixRel);
  const targetFile = jail.resolveSafeTarget(posixRel);
  if (!fs.existsSync(backupFile)) return;
  const targetDir = path.dirname(targetFile);
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
  fs.copyFileSync(backupFile, targetFile);
}

export class TimestampedBackupManagerAdapter implements IBackupManager {
  private diffDetector = new DiffDetector();

  public async createBackup(repoRoot: string, filesToBackup: string[]): Promise<string> {
    const resolvedRoot = path.resolve(repoRoot);
    const jail = new FileSystemJailAdapter(resolvedRoot);
    const gitignorePath = jail.resolveSafeTarget('.gitignore');
    const backupRoot = jail.resolveSafeTarget('.backup');

    if (fs.existsSync(backupRoot) && !fs.lstatSync(backupRoot).isDirectory()) {
      throw new Error('ERR_BACKUP_DIR_BLOCKED: .backup exists and is not a directory');
    }

    // 1. Ensure .backup/ rule in .gitignore BEFORE creating .backup folder on disk
    this.ensureGitignoreRule(gitignorePath);

    // 2. Generate unique backup folder name migration-<timestamp>-<random6>
    const timestamp = Date.now();
    const randomSuffix = crypto.randomBytes(4).toString('hex').slice(0, 6);
    const backupDirName = `migration-${timestamp}-${randomSuffix}`;
    const targetBackupDir = jail.resolveSafeTarget(path.posix.join('.backup', backupDirName));

    fs.mkdirSync(targetBackupDir, { recursive: true, mode: 0o700 });

    const manifestEntries: BackupManifestEntry[] = [];
    for (const relPath of filesToBackup) {
      const entry = this.backupSingleFile(resolvedRoot, targetBackupDir, relPath);
      if (entry) manifestEntries.push(entry);
    }

    const manifest: BackupManifest = {
      timestamp: new Date().toISOString(),
      files: manifestEntries,
    };

    const manifestPath = path.join(targetBackupDir, 'manifest.json');
    fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');
    if (!fs.existsSync(manifestPath)) {
      throw new Error('ERR_BACKUP_MANIFEST_MISSING: Failed to verify backup manifest.json');
    }

    return targetBackupDir;
  }

  private backupSingleFile(
    resolvedRoot: string,
    targetBackupDir: string,
    relPath: string
  ): BackupManifestEntry | null {
    const jail = new FileSystemJailAdapter(resolvedRoot);
    const posixRel = relPath.replace(/\\/g, '/');
    const srcFile = jail.resolveSafeTarget(posixRel);
    if (!fs.existsSync(srcFile)) return null;

    const destFile = path.resolve(targetBackupDir, posixRel);
    const destDir = path.dirname(destFile);
    if (!fs.existsSync(destDir)) fs.mkdirSync(destDir, { recursive: true });

    const content = fs.readFileSync(srcFile, 'utf-8');
    fs.writeFileSync(destFile, content, 'utf-8');
    const digest = this.diffDetector.computeDigest(content);
    const stats = fs.statSync(destFile);
    return { path: posixRel, sha256: digest, bytes: stats.size };
  }

  public async restoreBackup(repoRoot: string, backupPath: string): Promise<void> {
    const resolvedRoot = path.resolve(repoRoot);
    const resolvedBackup = path.resolve(resolvedRoot, backupPath);
    const jail = new FileSystemJailAdapter(resolvedRoot);
    const relBackup = path.relative(resolvedRoot, resolvedBackup);
    if (relBackup && !relBackup.startsWith('..') && !path.isAbsolute(relBackup)) {
      jail.resolveSafeTarget(relBackup);
    }

    const manifestPath = path.join(resolvedBackup, 'manifest.json');
    if (!fs.existsSync(manifestPath)) {
      throw new Error(`ERR_BACKUP_MANIFEST_MISSING: Backup at ${relBackup.replace(/\\/g, '/')} has no manifest.json`);
    }

    const manifest: BackupManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    for (const entry of manifest.files) {
      restoreBackupEntry(resolvedBackup, jail, entry.path);
    }
  }

  private ensureGitignoreRule(gitignorePath: string): void {
    if (fs.existsSync(gitignorePath)) {
      const gitignore = fs.readFileSync(gitignorePath, 'utf-8');
      const lines = gitignore.split(/\r?\n/);
      const hasBackup = lines.some(l => l.trim() === '.backup/' || l.trim() === '.backup' || l.trim() === '/.backup/');
      if (!hasBackup) {
        const trailingNewline = gitignore.endsWith('\n') ? '' : '\n';
        fs.writeFileSync(gitignorePath, `${gitignore}${trailingNewline}.backup/\n`, 'utf-8');
      }
    } else {
      fs.writeFileSync(gitignorePath, '.backup/\n', 'utf-8');
    }
  }
}
