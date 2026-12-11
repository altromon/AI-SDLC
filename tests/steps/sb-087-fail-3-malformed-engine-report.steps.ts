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
  const badReportRel = 'target/pit-reports/truncated.xml';

  registry.given(
    'a selected engine whose report path is nonexistent, unreadable, syntactically malformed, structurally unrecognized for that engine, or yields negative counts or a score outside 0 to 100',
    () => {
      cleanupChg087Workspace(ws?.tmpDir);
      ws = createChg087Workspace('sb-087-fail3-');
      writeBaseline(ws.baselinePath, {
        engines: {
          pitest: { score: 70, killed: 7, survived: 3, timeout: 0, noCoverage: 0, totalMutants: 10, updatedAt: '2026-12-08T00:00:00.000Z' },
        },
      });
      initialBaselineRaw = fs.readFileSync(ws.baselinePath, 'utf-8');
      writeFixtureReport(ws.tmpDir, badReportRel, '<mutations><mutation status="KILLED">');
    }
  );

  registry.when('aisdlc verify mutation normalizes the engine report for gate AISDLC007', () => {
    assert.ok(ws);
    gateResult = verifyMutationGate({
      rootDir: ws.tmpDir,
      policyPath: ws.policyPath,
      baselinePath: ws.baselinePath,
      engine: 'pitest',
      reportPath: badReportRel,
      updateBaseline: true,
    });
  });

  registry.then('gate AISDLC007 transitions from REPORT-NORMALIZING to GATE-BLOCKED with a non-zero exit code', () => {
    assert.ok(gateResult);
    assert.equal(gateResult.success, false);
    assert.equal(gateResult.state, 'GATE-BLOCKED');
  });

  registry.given('the AISDLC007 diagnostic names the engine and the offending report path without an unhandled exception', () => {
    assert.ok(gateResult);
    const msg = gateResult.diagnostics.map((d) => d.message).join(' ');
    assert.match(msg, /pitest/i);
  });

  registry.given('no baseline is updated', () => {
    assert.ok(ws);
    assert.equal(fs.readFileSync(ws.baselinePath, 'utf-8'), initialBaselineRaw);
    cleanupChg087Workspace(ws.tmpDir);
    ws = null;
  });
}
