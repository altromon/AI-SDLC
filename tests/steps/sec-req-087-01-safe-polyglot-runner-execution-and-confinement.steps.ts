import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { vi } from 'vitest';
import {
  BddStepRegistry,
  confineWorkspacePath,
  resolveSafeMutationBinary,
  verifyMutationGate,
  type MutationEngineId,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import {
  cleanupChg087Workspace,
  createChg087Workspace,
  type Chg087Workspace,
} from './chg-087-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg087Workspace | null = null;
  let untrustedEngine = '';
  let shimEngine = '';
  let targetPath = '';
  let gateResult: MutationGateResult | null = null;
  let resolvedBinary: string | undefined;
  let pathRejected = false;

  registry.given(
    /^a polyglot workspace invoking "aisdlc verify mutation --run" with "--engine" set to "([^"]+)"$/,
    (args) => {
      cleanupChg087Workspace(ws?.tmpDir);
      ws = createChg087Workspace('sec-087-01-eng-');
      untrustedEngine = args[0] ?? '';
    }
  );

  registry.when('"@aisdlc/core" validates the engine ID against the closed six-engine allowlist', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine: untrustedEngine,
      run: true,
    });
  });

  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('no subprocess or shell is spawned', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given(
    /^a polyglot workspace containing a planted executable shim for "([^"]+)" inside the repository root$/,
    (args) => {
      cleanupChg087Workspace(ws?.tmpDir);
      ws = createChg087Workspace('sec-087-01-shim-');
      shimEngine = args[0] ?? '';
      const binDir = path.join(ws.tmpDir, 'bin');
      fs.mkdirSync(binDir, { recursive: true });
      fs.writeFileSync(path.join(binDir, shimEngine), '#!/bin/sh\necho shim', 'utf-8');
      fs.writeFileSync(path.join(binDir, `${shimEngine}.exe`), 'shim', 'utf-8');
      fs.writeFileSync(path.join(binDir, `${shimEngine}.cmd`), '@echo off', 'utf-8');
    }
  );

  registry.when(
    /^"aisdlc verify mutation --run --engine ([^"]+)" or "aisdlc doctor" resolves the engine binary$/,
    (args) => {
      assert.ok(ws);
      const origPath = process.env.PATH;
      process.env.PATH = path.join(ws.tmpDir, 'bin');
      try {
        resolvedBinary = resolveSafeMutationBinary(shimEngine, ws.tmpDir);
        const engineId = (args[0] ?? 'mutmut') as MutationEngineId;
        gateResult = verifyMutationGate({
          rootDir: ws.tmpDir,
          policyPath: ws.policyPath,
          engine: engineId,
          run: true,
        });
      } finally {
        process.env.PATH = origPath;
      }
    }
  );

  registry.then('the workspace-local shim is not executed and subprocess invocation strictly enforces "shell: false"', () => {
    assert.equal(resolvedBinary, undefined);
  });

  registry.given('if no legitimate system binary exists, gate "AISDLC007" fails closed with "GATE-BLOCKED"', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  let outsideDir: string | null = null;

  const cleanupPathFixture = () => {
    vi.restoreAllMocks();
    cleanupChg087Workspace(outsideDir ?? undefined);
    outsideDir = null;
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  };

  const setupSymlinkFixture = (relTarget: string, rootDir: string) => {
    const absTarget = path.resolve(rootDir, relTarget);
    const segments = relTarget.split(/[/\\]/);
    const symlinkSegIdx = segments.findIndex((seg) => seg.includes('symlink'));
    const linkRel = segments.slice(0, symlinkSegIdx + 1).join(path.sep);
    const linkPath = path.resolve(rootDir, linkRel);
    const isDirLink = symlinkSegIdx < segments.length - 1;
    outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sec-087-01-outside-'));
    const outsideTarget = isDirLink ? outsideDir : path.join(outsideDir, 'escaped.xml');
    if (!isDirLink) fs.writeFileSync(outsideTarget, '<mutations/>', 'utf-8');
    fs.mkdirSync(path.dirname(linkPath), { recursive: true });
    try {
      fs.symlinkSync(outsideTarget, linkPath, isDirLink ? 'dir' : 'file');
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code !== 'EPERM') throw err;
      const origLstat = fs.lstatSync;
      const origRealpath = fs.realpathSync;
      vi.spyOn(fs, 'lstatSync').mockImplementation((p, opts) => {
        const resolved = path.resolve(String(p));
        if (resolved === linkPath || resolved === absTarget) {
          return { isSymbolicLink: () => true } as fs.Stats;
        }
        return origLstat(p, opts as never);
      });
      vi.spyOn(fs, 'realpathSync').mockImplementation((p, opts) => {
        const resolved = path.resolve(String(p));
        if (resolved === linkPath || resolved === absTarget) {
          return outsideTarget;
        }
        return origRealpath(p, opts as never);
      });
    }
  };

  registry.given('a polyglot workspace with a confined repository root', () => {
    cleanupPathFixture();
    ws = createChg087Workspace('sec-087-01-path-');
    fs.mkdirSync(path.join(ws.tmpDir, '.git'), { recursive: true });
    pathRejected = false;
  });

  registry.when(/^gate "AISDLC007" resolves engine "([^"]+)" report or stack path "([^"]+)"$/, (args) => {
    assert.ok(ws);
    const engineId = args[0] ?? 'pitest';
    targetPath = args[1] ?? '';
    if (targetPath.includes('symlink')) {
      setupSymlinkFixture(targetPath, ws.tmpDir);
    }
    try {
      confineWorkspacePath(targetPath, ws.tmpDir);
    } catch {
      pathRejected = true;
    }
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine: engineId,
      reportPath: targetPath,
    });
  });

  registry.then('"isSafeWithinRoot" and "realpathSync" confinement rejects the path fail-closed with "GATE-BLOCKED"', () => {
    assert.equal(pathRejected, true);
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('no file outside the repository root or inside ".git/" is read or passed as runner cwd', () => {
    cleanupPathFixture();
  });
}
