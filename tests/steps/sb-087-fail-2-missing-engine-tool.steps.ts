import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  MutationToolsHealthCheck,
  verifyMutationGate,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import {
  cleanupChg087Workspace,
  createChg087Workspace,
  type Chg087Workspace,
} from './chg-087-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg087Workspace | null = null;
  let gateResult: MutationGateResult | null = null;
  let origPath: string | undefined;

  registry.given('a workspace whose detected or selected engine is cargo-mutants', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sb-087-fail2-');
    fs.writeFileSync(path.join(ws.tmpDir, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');
  });

  registry.given('the cargo-mutants tool is not resolvable on the host', () => {
    assert.ok(ws);
    origPath = process.env.PATH;
    const emptyBin = path.join(ws.tmpDir, 'empty-bin');
    fs.mkdirSync(emptyBin, { recursive: true });
    process.env.PATH = emptyBin;
  });

  registry.when('aisdlc verify mutation --run evaluates gate AISDLC007', () => {
    assert.ok(ws);
    try {
      gateResult = verifyMutationGate({
        rootDir: ws.tmpDir,
        policyPath: ws.policyPath,
        run: true,
      });
    } finally {
      if (origPath !== undefined) process.env.PATH = origPath;
    }
  });

  registry.then('gate AISDLC007 transitions from ENGINE-RESOLUTION to GATE-BLOCKED with a non-zero exit code without spawning a shell', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('the AISDLC007 diagnostic names the missing engine tool and an installation remediation', () => {
    assert.ok(gateResult);
    const msg = gateResult.diagnostics.map((d) => d.message).join(' ');
    assert.match(msg, /cargo-mutants/i);
    assert.match(msg, /cargo install cargo-mutants/i);
  });

  registry.given('the engine is never silently skipped or reported as passing', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
  });

  registry.given('aisdlc doctor reports the cargo-mutants engine as unavailable for the Rust stack with the same remediation', async () => {
    assert.ok(ws);
    const saved = process.env.PATH;
    process.env.PATH = path.join(ws.tmpDir, 'empty-bin');
    try {
      const check = new MutationToolsHealthCheck();
      const doc = await check.inspect({ rootDir: ws.tmpDir, timeout: 1000 });
      const finding = doc.findings.find((f) => f.id === 'WARN_MUTATION_TOOL_CARGO_MUTANTS_MISSING');
      assert.ok(finding);
      assert.equal(finding.status, 'warn');
      assert.ok(finding.remediation?.includes('cargo install cargo-mutants'));
    } finally {
      process.env.PATH = saved;
      cleanupChg087Workspace(ws.tmpDir);
      ws = null;
    }
  });
}
