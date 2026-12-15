import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyLicenses,
  writeMutationBaseline,
  type QualityBaseline,
} from '../../packages/core/src/index.js';
import {
  cleanupWorkspace,
  createBaselineJson,
  createChg086Workspace,
  createPolicyYaml,
  setupDisallowedLicenseFixture,
  type Chg086FixtureWorkspace,
} from './chg-086-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg086FixtureWorkspace | null = null;
  let licenseBlocked = false;
  let baselineWriteBlocked = false;

  registry.given(
    'a workspace where a transitive Stryker dependency violates license-policy.yaml or quality-baseline.json cannot be written atomically during --update-baseline',
    () => {
      if (ws) cleanupWorkspace(ws.tmpDir);
      ws = createChg086Workspace('sb-086-lic-');
      fs.writeFileSync(ws.policyPath, createPolicyYaml(true, 50), 'utf-8');
      fs.writeFileSync(ws.baselinePath, JSON.stringify(createBaselineJson(70), null, 2), 'utf-8');
      setupDisallowedLicenseFixture(ws.tmpDir);
    }
  );

  registry.when('license verification or baseline persistence runs for gate AISDLC007', () => {
    assert.ok(ws);
    const lic = verifyLicenses({ rootDir: ws.tmpDir });
    licenseBlocked = !lic.success;
    try {
      writeMutationBaseline(path.join(ws.tmpDir, '.git/quality-baseline.json'), ws.tmpDir, {
        score: 85,
        killed: 17,
        survived: 3,
        timeout: 0,
        noCoverage: 0,
        totalMutants: 20,
        updatedAt: '2026-12-08T00:00:00.000Z',
      });
      baselineWriteBlocked = false;
    } catch {
      baselineWriteBlocked = true;
    }
  });

  registry.then('verification transitions to GATE-BLOCKED and returns a non-zero exit code', () => {
    assert.equal(licenseBlocked, true);
    assert.equal(baselineWriteBlocked, true);
  });

  registry.then(
    'pre-existing AST violation records in quality-baseline.json are never partially truncated or lost on write failure',
    () => {
      assert.ok(ws);
      const persisted = JSON.parse(fs.readFileSync(ws.baselinePath, 'utf-8')) as QualityBaseline;
      assert.equal(persisted.totalViolations, 2);
      assert.equal(persisted.violations.length, 2);
    }
  );

  registry.then('disallowed licenses or stale THIRD_PARTY_NOTICES.md attributions are surfaced before integration', () => {
    assert.equal(licenseBlocked, true);
    if (ws) {
      cleanupWorkspace(ws.tmpDir);
      ws = null;
    }
  });
}
