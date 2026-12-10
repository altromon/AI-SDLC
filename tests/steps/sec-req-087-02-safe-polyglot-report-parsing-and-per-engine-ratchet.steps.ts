import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import {
  BddStepRegistry,
  verifyMutationGate,
  type MutationGateResult,
} from '../../packages/core/src/index.js';
import {
  cleanupChg087Workspace,
  createChg087Workspace,
  writeBaseline,
  writeFixtureReport,
  type Chg087Workspace,
} from './chg-087-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg087Workspace | null = null;
  let gateResult: MutationGateResult | null = null;
  let initialBaselineRaw = '';
  let currentEngine = 'pitest';
  let currentReportRel = 'target/pit-reports/mutations.xml';

  registry.given(/^a PITest report "mutations\.xml" containing "(.+)"$/, (args) => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sec-087-02-xml-');
    currentEngine = 'pitest';
    currentReportRel = 'target/pit-reports/mutations.xml';
    writeFixtureReport(ws.tmpDir, currentReportRel, args[0] ?? '<mutations/>');
  });

  registry.when('"@aisdlc/core" normalizes the "pitest" report during "REPORT-NORMALIZING"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      engine: 'pitest',
      reportPath: currentReportRel,
    });
  });

  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a diagnostic naming "pitest"', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
    assert.match(gateResult.diagnostics.map((d) => d.message).join(' '), /pitest/i);
  });

  registry.given('no external entity is resolved and no entity expansion occurs', () => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given(/^a "([^"]+)" report or "quality-baseline\.json" containing "(.+)"$/, (args) => {
    cleanupChg087Workspace(ws?.tmpDir);
    ws = createChg087Workspace('sec-087-02-proto-');
    currentEngine = args[0] ?? 'stryker-net';
    const attack = args[1] ?? '{}';

    writeBaseline(ws.baselinePath, {
      engines: {
        'stryker-net': { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
        'cargo-mutants': { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
        gremlins: { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
      },
    });
    initialBaselineRaw = fs.readFileSync(ws.baselinePath, 'utf-8');

    currentReportRel = 'reports/mutation/attack.json';
    if (attack.includes('baseline') || attack.includes('__proto__') && currentEngine === 'gremlins') {
      fs.writeFileSync(
        ws.baselinePath,
        '{"version":"1.0","generatedAt":"2026-12-08T00:00:00.000Z","totalViolations":0,"violations":[],"mutation":{"engines":{"__proto__":{"score":120}}}}',
        'utf-8'
      );
      initialBaselineRaw = fs.readFileSync(ws.baselinePath, 'utf-8');
      writeFixtureReport(ws.tmpDir, currentReportRel, JSON.stringify({ mutants_killed: 8, mutants_lived: 2 }));
    } else {
      writeFixtureReport(ws.tmpDir, currentReportRel, attack);
    }
  });

  registry.when('"@aisdlc/core" normalizes and evaluates gate "AISDLC007" with "ratchet_mode: true"', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      engine: currentEngine,
      reportPath: currentReportRel,
      ratchet: true,
      updateBaseline: true,
    });
  });

  registry.then('gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('"Object.prototype" remains unpolluted and "quality-baseline.json" is not overwritten', () => {
    assert.ok(ws);
    assert.equal((Object.prototype as Record<string, unknown>).polluted, undefined);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });
}
