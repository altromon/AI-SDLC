/**
 * Cites: SPEC-CHG-091-OPERATIONAL-MANUALS-AND-SITE, SB-091-NOMINAL-MANUALS-AND-SITE, SB-091-FAIL-1-MANUALS-COVERAGE-GUARD, UC-091-OPERATIONAL-MANUALS-AND-SITE
 * Tag: @CHG-091-OPERATIONAL-MANUALS-AND-SITE @automated @regression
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
  PROCESS_GUIDE_PATHS,
  README_PATHS,
  ROOT_DIR,
  cleanupWorkspace,
  createFailGuardWorkspace,
  extractImplementedDiagnosticCodes,
  findMissingDiagnosticCodes,
  findVersionDriftManifests,
  parseMarkdownFrontmatter,
  validateManualAgainstSchema,
} from './chg-091-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let extractedCodes: string[] = [];
  let rootManualsResult: ManualsVerificationResult | null = null;
  let sentinelManualsResult: ManualsVerificationResult | null = null;

  const tmpDirs: string[] = [];
  let missingManualsRes: ManualsVerificationResult | null = null;
  let omittedTargetRes: ManualsVerificationResult | null = null;
  let omittedCodeMissing: string[] = [];
  let driftedManifests: string[] = [];
  let gapWorkspaceDir = '';

  const resetFailState = (): void => {
    while (tmpDirs.length > 0) cleanupWorkspace(tmpDirs.pop());
    missingManualsRes = null;
    omittedTargetRes = null;
    omittedCodeMissing = [];
    driftedManifests = [];
    gapWorkspaceDir = '';
  };

  registry.given(
    'active PDaC v0.3 product and architecture specifications in specs/ and the canonical PRODUCT001-113 and AISDLC001-008 diagnostic registries',
    () => {
      assert.ok(fs.existsSync(path.join(ROOT_DIR, 'specs', 'product')));
      assert.ok(fs.existsSync(path.join(ROOT_DIR, 'specs', 'architecture')));
      extractedCodes = extractImplementedDiagnosticCodes(ROOT_DIR);
      assert.equal(extractedCodes.length, CANONICAL_58_CODES.length);
    }
  );

  registry.given('package manifests pinned at software version 6.0.0', () => {
    assert.deepEqual(findVersionDriftManifests(ROOT_DIR), []);
  });

  registry.when(
    'operational manuals, Sentinel Core example manuals, package and process documentation, and GitHub Pages site assets are generated and verified',
    () => {
      rootManualsResult = verifyManuals({ rootDir: ROOT_DIR, strict: true });
      sentinelManualsResult = verifyManuals({
        rootDir: path.join(ROOT_DIR, 'examples', 'sentinel-core'),
        strict: true,
      });
    }
  );

  registry.then(
    'manuals/man-user-aisdlc.md (MAN-USER-AISDLC) exists in English and covers 100% of active JRN-* and UC-* artifacts plus the complete catalog of PRODUCT001-113 and AISDLC001-008 codes',
    () => {
      const userManualPath = path.join(ROOT_DIR, 'manuals', 'man-user-aisdlc.md');
      assert.ok(fs.existsSync(userManualPath), 'manuals/man-user-aisdlc.md must exist');
      const { fm, body } = parseMarkdownFrontmatter(userManualPath);
      assert.equal(fm.id, 'MAN-USER-AISDLC');
      assert.equal(fm.type, 'user-manual');
      assert.deepEqual(
        validateManualAgainstSchema(fm, path.join(ROOT_DIR, 'schemas', 'manuals', 'user-manual.schema.json')),
        []
      );
      assert.ok(!body.includes('Manual de Usuario'));
      assert.ok(rootManualsResult);
      assert.equal(rootManualsResult.coverage.userCoveragePct, 100);
      assert.deepEqual(findMissingDiagnosticCodes(fs.readFileSync(userManualPath, 'utf-8'), extractedCodes), []);
    }
  );

  registry.given(
    'manuals/man-prod-aisdlc.md (MAN-PROD-AISDLC) exists in English and covers 100% of active CMP-* components and any active SEC-ENC-* enclaves',
    () => {
      const prodManualPath = path.join(ROOT_DIR, 'manuals', 'man-prod-aisdlc.md');
      assert.ok(fs.existsSync(prodManualPath), 'manuals/man-prod-aisdlc.md must exist');
      const { fm, body } = parseMarkdownFrontmatter(prodManualPath);
      assert.equal(fm.id, 'MAN-PROD-AISDLC');
      assert.equal(fm.type, 'production-manual');
      assert.deepEqual(
        validateManualAgainstSchema(fm, path.join(ROOT_DIR, 'schemas', 'manuals', 'production-manual.schema.json')),
        []
      );
      assert.ok(!body.includes('Manual de Producción'));
      assert.ok(rootManualsResult);
      assert.equal(rootManualsResult.success, true);
      assert.equal(rootManualsResult.coverage.productionCoveragePct, 100);
    }
  );

  registry.given(
    'examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md and MAN-PROD-SENTINELCORE.md, all 5 README.md files, and process/09_agent_protocols.md, process/10_quality_management_and_release_gates.md, and process/11_git_branching_and_lifecycle.md reflect v6.0.0 and PDaC v0.3',
    () => {
      assert.ok(sentinelManualsResult);
      assert.equal(sentinelManualsResult.success, true);
      assert.equal(sentinelManualsResult.coverage.userCoveragePct, 100);
      assert.equal(sentinelManualsResult.coverage.productionCoveragePct, 100);
      const sentinelFiles = [
        'examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md',
        'examples/sentinel-core/manuals/MAN-PROD-SENTINELCORE.md',
      ];
      for (const rel of sentinelFiles) {
        const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf-8');
        assert.match(content, /[67]\.0\.0/);
        assert.match(content, /PDaC\s*v0\.3/i);
      }
      for (const rel of [...README_PATHS, ...PROCESS_GUIDE_PATHS]) {
        const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf-8');
        assert.match(content, /7\.1\.0/);
        assert.match(content, /PDaC\s*v0\.3/i);
      }
    }
  );

  registry.given(
    'site/index.html is updated and site/dashboard.html renders PDaC v0.3 nodes (TERM, LC, SB, CON) and the Operational Manuals tab at 100% coverage',
    () => {
      const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'site', 'index.html'), 'utf-8');
      assert.match(indexHtml, /PDaC\s*v0\.3/i);
      assert.ok(!/<title>AI-SDLC v5\.0/i.test(indexHtml));
      assert.ok(!/What's New in v6\.0\.0/i.test(indexHtml));
      const dashHtml = fs.readFileSync(path.join(ROOT_DIR, 'site', 'dashboard.html'), 'utf-8');
      for (const nodeType of ['domain-term', 'domain-lifecycle', 'structured-behaviour', 'constraint']) {
        assert.ok(dashHtml.includes(nodeType));
      }
      assert.ok(dashHtml.includes('MAN-USER-AISDLC'));
      assert.ok(dashHtml.includes('MAN-PROD-AISDLC'));
      assert.match(dashHtml, /100%/);
    }
  );

  registry.given('all version manifests remain at 6.0.0 without bumping to 7.0.0', () => {
    assert.deepEqual(findVersionDriftManifests(ROOT_DIR), []);
  });

  registry.given(
    'an operational manuals directory missing manuals/man-user-aisdlc.md or manuals/man-prod-aisdlc.md, omitting an active JRN-*, UC-*, CMP-*, or PRODUCT/AISDLC diagnostic code, or a manifest bumped beyond 6.0.0',
    () => {
      resetFailState();
      const wsMissing = createFailGuardWorkspace('spec-091-miss-', { missingManuals: true });
      const wsOmitted = createFailGuardWorkspace('spec-091-omit-', { omitUc: true, omitCmp: true });
      const wsCode = createFailGuardWorkspace('spec-091-code-', { omitCode: 'PRODUCT113' });
      const wsDrift = createFailGuardWorkspace('spec-091-drift-', { bumpManifestTo: '8.0.0' });
      tmpDirs.push(wsMissing, wsOmitted, wsCode, wsDrift);
      gapWorkspaceDir = wsOmitted;
    }
  );

  registry.when('manual coverage verification and release-version checks execute against the repository', () => {
    const [wsMissing, wsOmitted, wsCode, wsDrift] = tmpDirs;
    assert.ok(wsMissing && wsOmitted && wsCode && wsDrift);
    missingManualsRes = verifyManuals({ rootDir: wsMissing, strict: true });
    omittedTargetRes = verifyManuals({ rootDir: wsOmitted, strict: true });
    omittedCodeMissing = findMissingDiagnosticCodes(
      fs.readFileSync(path.join(wsCode, 'manuals', 'man-user-aisdlc.md'), 'utf-8'),
      CANONICAL_58_CODES
    );
    driftedManifests = findVersionDriftManifests(wsDrift);
  });

  registry.then(
    'verifyManuals reports missing or uncovered JRN-*, UC-*, or CMP-* identifiers and fails 100% Operational Manuals coverage',
    () => {
      assert.ok(missingManualsRes);
      assert.equal(missingManualsRes.success, false);
      assert.equal(missingManualsRes.status, 'FAILED');
      assert.ok(omittedTargetRes);
      assert.equal(omittedTargetRes.success, false);
      assert.equal(omittedTargetRes.status, 'FAILED');
      assert.ok(omittedTargetRes.coverage.uncoveredUseCases.includes('UC-001'));
      assert.ok(omittedTargetRes.coverage.uncoveredComponents.includes('CMP-001'));
      assert.deepEqual(omittedCodeMissing, ['PRODUCT113']);
    }
  );

  registry.given('the dashboard Operational Manuals tab reflects the coverage gap rather than reporting 100%', () => {
    assert.ok(gapWorkspaceDir && omittedTargetRes);
    const graphData = buildGraphElements(gapWorkspaceDir);
    const metrics = collectDashboardMetrics(gapWorkspaceDir);
    metrics.manuals = omittedTargetRes;
    const html = renderDashboardHtml(graphData, metrics);
    const idx = html.indexOf('id="tab-manuals"');
    assert.ok(idx !== -1);
    const section = html.slice(idx, idx + 4000);
    assert.ok(section.includes('UC-001'));
    assert.ok(section.includes('CMP-001'));
  });

  registry.given('version consistency verification flags any manifest drift away from 6.0.0', () => {
    assert.ok(driftedManifests.some((d) => d.includes('package.json') && d.includes('8.0.0')));
    resetFailState();
  });
}
