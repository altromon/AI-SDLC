/**
 * Cites: SB-091-FAIL-1-MANUALS-COVERAGE-GUARD, UC-091-OPERATIONAL-MANUALS-AND-SITE, BR-SPEC-TRACEABILITY-INVARIANT
 * Tag: @SB-091-FAIL-1-MANUALS-COVERAGE-GUARD @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  buildGraphElements,
  collectDashboardMetrics,
  renderDashboardHtml,
  verifyManuals,
  type ManualsVerificationResult,
} from '../../packages/core/src/index.js';
import {
  CANONICAL_58_CODES,
  cleanupWorkspace,
  createFailGuardWorkspace,
  findMissingDiagnosticCodes,
  findVersionDriftManifests,
} from './chg-091-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  const tmpDirs: string[] = [];
  let missingManualsRes: ManualsVerificationResult | null = null;
  let omittedTargetRes: ManualsVerificationResult | null = null;
  let omittedCodeMissing: string[] = [];
  let driftedManifests: string[] = [];
  let gapWorkspaceDir = '';

  const resetAll = (): void => {
    while (tmpDirs.length > 0) cleanupWorkspace(tmpDirs.pop());
    missingManualsRes = null;
    omittedTargetRes = null;
    omittedCodeMissing = [];
    driftedManifests = [];
    gapWorkspaceDir = '';
  };

  registry.given(
    'an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0',
    () => {
      resetAll();
      const wsMissing = createFailGuardWorkspace('sb-091-fail-miss-', { missingManuals: true });
      const wsOmitted = createFailGuardWorkspace('sb-091-fail-omit-', { omitUc: true, omitCmp: true });
      const wsCode = createFailGuardWorkspace('sb-091-fail-code-', { omitCode: 'PRODUCT113' });
      const wsDrift = createFailGuardWorkspace('sb-091-fail-drift-', { bumpManifestTo: '7.0.0' });
      tmpDirs.push(wsMissing, wsOmitted, wsCode, wsDrift);
      gapWorkspaceDir = wsOmitted;
    }
  );

  registry.when('manual coverage verification and release-version checks execute against the repository', () => {
    const [wsMissing, wsOmitted, wsCode, wsDrift] = tmpDirs;
    assert.ok(wsMissing && wsOmitted && wsCode && wsDrift);

    missingManualsRes = verifyManuals({ rootDir: wsMissing, strict: true });
    omittedTargetRes = verifyManuals({ rootDir: wsOmitted, strict: true });

    const codeManual = fs.readFileSync(path.join(wsCode, 'manuals', 'man-user-aisdlc.md'), 'utf-8');
    omittedCodeMissing = findMissingDiagnosticCodes(codeManual, CANONICAL_58_CODES);

    driftedManifests = findVersionDriftManifests(wsDrift);
  });

  registry.then(
    'verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage',
    () => {
      assert.ok(missingManualsRes);
      assert.equal(missingManualsRes.success, false);
      assert.equal(missingManualsRes.status, 'FAILED');
      assert.ok(missingManualsRes.violations.length > 0);

      assert.ok(omittedTargetRes);
      assert.equal(omittedTargetRes.success, false);
      assert.equal(omittedTargetRes.status, 'FAILED');
      assert.ok(omittedTargetRes.coverage.uncoveredUseCases.includes('UC-001'));
      assert.ok(omittedTargetRes.coverage.uncoveredComponents.includes('CMP-001'));
      assert.ok(omittedTargetRes.coverage.userCoveragePct < 100);
      assert.ok(omittedTargetRes.coverage.productionCoveragePct < 100);
      assert.deepEqual(omittedCodeMissing, ['PRODUCT113']);
    }
  );

  registry.given('the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%', () => {
    assert.ok(gapWorkspaceDir);
    assert.ok(omittedTargetRes);
    const graphData = buildGraphElements(gapWorkspaceDir);
    const metrics = collectDashboardMetrics(gapWorkspaceDir);
    metrics.manuals = omittedTargetRes;
    const html = renderDashboardHtml(graphData, metrics);
    const manualsIdx = html.indexOf('id="tab-manuals"');
    assert.ok(manualsIdx !== -1, 'Dashboard HTML must render #tab-manuals');
    const manualsSection = html.slice(manualsIdx, manualsIdx + 4000);
    assert.ok(manualsSection.includes('UC-001'), 'Manuals tab must surface uncovered UC-001');
    assert.ok(manualsSection.includes('CMP-001'), 'Manuals tab must surface uncovered CMP-001');
    assert.ok(manualsSection.includes('50%') || manualsSection.includes('0%'), 'Manuals tab must show sub-100% coverage');
  });

  registry.given('version consistency verification flags any manifest drift away from 6.0.0', () => {
    assert.ok(driftedManifests.some((d) => d.includes('package.json') && d.includes('7.0.0')));
    resetAll();
  });
}
