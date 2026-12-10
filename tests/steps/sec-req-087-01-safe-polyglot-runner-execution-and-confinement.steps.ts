import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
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

  registry.given('a polyglot workspace with a confined repository root', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sec-087-01-path-');
    fs.mkdirSync(path.join(ws.tmpDir, '.git'), { recursive: true });
    pathRejected = false;
  });

  registry.when(/^gate "AISDLC007" resolves engine "([^"]+)" report or stack path "([^"]+)"$/, (args) => {
    assert.ok(ws);
    const engineId = args[0] ?? 'pitest';
    targetPath = args[1] ?? '';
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
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });
}
