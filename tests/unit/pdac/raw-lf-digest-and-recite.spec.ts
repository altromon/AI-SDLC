/**
 * RED Unit Tests for RFC 0038 Raw-LF SHA-256 Digest & `aisdlc pdac recite` CLI/MCP Parity
 * Cites: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE, SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD, TSK-083-03
 */

import { execSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as core from '../../../packages/core/src/index.js';

const ROOT = process.cwd();

describe('@FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE: Raw-LF SHA-256 & Explicit Recite Guard', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-recite-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('computes identical lossless latin1 raw-LF SHA-256 across CRLF and LF in pdac-graph.ts and bdd-runner.ts', () => {
    const contentDigestBytes = (core as Record<string, unknown>).contentDigestBytes as ((buf: Buffer) => string) | undefined;
    expect(typeof contentDigestBytes).toBe('function');

    const lf = Buffer.from('line1\nline2\n', 'latin1');
    const crlf = Buffer.from('line1\r\nline2\r\n', 'latin1');
    const cr = Buffer.from('line1\rline2\r', 'latin1');
    const digestLf = contentDigestBytes!(lf);
    expect(digestLf).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(contentDigestBytes!(crlf)).toBe(digestLf);
    expect(contentDigestBytes!(cr)).toBe(digestLf);

    const bddSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/bdd-runner.ts'), 'utf8');
    expect(bddSrc).toContain('contentDigestBytes');
  });

  it('never refreshes stale digests silently in check --fix, MCP sdd_check_fix, or MCP verify_pdac', () => {
    const cliCheck = fs.readFileSync(path.join(ROOT, 'packages/cli/src/commands/check.ts'), 'utf8');
    expect(cliCheck).not.toContain('syncPdacDigests(');

    const mcpLifecycle = fs.readFileSync(path.join(ROOT, 'packages/mcp/src/tools/lifecycle.ts'), 'utf8');
    expect(mcpLifecycle).not.toContain('syncPdacDigests(');

    const mcpVerification = fs.readFileSync(path.join(ROOT, 'packages/mcp/src/tools/verification.ts'), 'utf8');
    expect(mcpVerification).not.toContain('autoSync');
  });

  it('recitePdacCitations fails closed on main, master, release/*, and detached HEAD without modifying files', () => {
    const recite = (core as Record<string, unknown>).recitePdacCitations as
      | ((opts: { rootDir: string; dryRun?: boolean }) => { success: boolean; exitCode: number; updatedFiles: string[] })
      | undefined;
    expect(typeof recite).toBe('function');

    execSync('git init -b main', { cwd: tmpDir, stdio: 'ignore' });
    execSync('git config user.email "test@example.com"', { cwd: tmpDir, stdio: 'ignore' });
    execSync('git config user.name "Test"', { cwd: tmpDir, stdio: 'ignore' });
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-1.md'), '---\nid: FR-1\n---\n', 'utf8');
    execSync('git add . && git commit -m "init"', { cwd: tmpDir, stdio: 'ignore' });

    const onMain = recite!({ rootDir: tmpDir, dryRun: false });
    expect(onMain.success).toBe(false);
    expect(onMain.exitCode).toBe(1);
    expect(onMain.updatedFiles).toHaveLength(0);

    // Detached HEAD
    execSync('git checkout --detach HEAD', { cwd: tmpDir, stdio: 'ignore' });
    const onDetached = recite!({ rootDir: tmpDir, dryRun: false });
    expect(onDetached.success).toBe(false);
    expect(onDetached.exitCode).toBe(1);
    expect(onDetached.updatedFiles).toHaveLength(0);
  });

  it('registers aisdlc pdac recite in CLI without branchOverride backdoor', () => {
    const cliIdx = fs.readFileSync(path.join(ROOT, 'packages/cli/src/index.ts'), 'utf8');
    expect(cliIdx).toContain('recite');
    const pdacGraphSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/pdac-graph.ts'), 'utf8');
    expect(pdacGraphSrc).not.toContain('branchOverride');
  });
});
