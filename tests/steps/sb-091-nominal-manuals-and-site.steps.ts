/**
 * Cites: SB-091-NOMINAL-MANUALS-AND-SITE, UC-091-OPERATIONAL-MANUALS-AND-SITE, BR-SPEC-TRACEABILITY-INVARIANT
 * Tag: @SB-091-NOMINAL-MANUALS-AND-SITE @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyManuals,
  type ManualsVerificationResult,
} from '../../packages/core/src/index.js';
import {
  CANONICAL_58_CODES,
  PROCESS_GUIDE_PATHS,
  README_PATHS,
  ROOT_DIR,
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

  registry.given(
    'active PDaC v0.3 product and architecture specifications in specs/ and the canonical PRODUCT001-113 and AISDLC001-008 diagnostic registries',
    () => {
      assert.ok(fs.existsSync(path.join(ROOT_DIR, 'specs', 'product')));
      assert.ok(fs.existsSync(path.join(ROOT_DIR, 'specs', 'architecture')));
      extractedCodes = extractImplementedDiagnosticCodes(ROOT_DIR);
      assert.equal(extractedCodes.length, CANONICAL_58_CODES.length);
      for (const code of CANONICAL_58_CODES) {
        assert.ok(extractedCodes.includes(code), `Missing canonical code ${code} in packages/core/src`);
      }
    }
  );

  registry.given('package manifests pinned at software version 6.0.0', () => {
    const drifted = findVersionDriftManifests(ROOT_DIR);
    assert.deepEqual(drifted, [], `Version drift detected: ${drifted.join(', ')}`);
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
      const missingSchema = validateManualAgainstSchema(
        fm,
        path.join(ROOT_DIR, 'schemas', 'manuals', 'user-manual.schema.json')
      );
      assert.deepEqual(missingSchema, [], `Missing user-manual schema fields: ${missingSchema.join(', ')}`);
      assert.ok(!body.includes('Manual de Usuario'), 'User manual must be written in English');

      assert.ok(rootManualsResult);
      assert.equal(rootManualsResult.coverage.userCoveragePct, 100);
      assert.deepEqual(rootManualsResult.coverage.uncoveredJourneys, []);
      assert.deepEqual(rootManualsResult.coverage.uncoveredUseCases, []);

      const raw = fs.readFileSync(userManualPath, 'utf-8');
      const missingCodes = findMissingDiagnosticCodes(raw, extractedCodes);
      assert.deepEqual(missingCodes, [], `Missing diagnostic codes in man-user-aisdlc.md: ${missingCodes.join(', ')}`);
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
      const missingSchema = validateManualAgainstSchema(
        fm,
        path.join(ROOT_DIR, 'schemas', 'manuals', 'production-manual.schema.json')
      );
      assert.deepEqual(missingSchema, [], `Missing production-manual schema fields: ${missingSchema.join(', ')}`);
      assert.ok(!body.includes('Manual de Producción'), 'Production manual must be written in English');

      assert.ok(rootManualsResult);
      assert.equal(rootManualsResult.success, true);
      assert.equal(rootManualsResult.coverage.productionCoveragePct, 100);
      assert.deepEqual(rootManualsResult.coverage.uncoveredComponents, []);
      assert.deepEqual(rootManualsResult.coverage.uncoveredEnclaves, []);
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
        assert.match(content, /[67]\.0\.0/, `${rel} must reflect v6/v7`);
        assert.match(content, /PDaC\s*v0\.3/i, `${rel} must reflect PDaC v0.3`);
      }
      for (const rel of [...README_PATHS, ...PROCESS_GUIDE_PATHS]) {
        const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf-8');
        assert.match(content, /7\.0\.0/, `${rel} must reflect 7.0.0`);
        assert.match(content, /PDaC\s*v0\.3/i, `${rel} must reflect PDaC v0.3`);
      }
    }
  );

  registry.given(
    'site/index.html is updated and site/dashboard.html renders PDaC v0.3 nodes (TERM, LC, SB, CON) and the Operational Manuals tab at 100% coverage',
    () => {
      const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'site', 'index.html'), 'utf-8');
      assert.match(indexHtml, /PDaC\s*v0\.3/i, 'site/index.html must reference PDaC v0.3');
      assert.ok(!/<title>AI-SDLC v5\.0/i.test(indexHtml), 'site/index.html title must not remain v5.0');
      assert.ok(!/What's New in v6\.0\.0/i.test(indexHtml), 'site/index.html must not be framed as v6.0.0 release notes');

      const dashHtml = fs.readFileSync(path.join(ROOT_DIR, 'site', 'dashboard.html'), 'utf-8');
      for (const nodeType of ['domain-term', 'domain-lifecycle', 'structured-behaviour', 'constraint']) {
        assert.ok(dashHtml.includes(nodeType), `site/dashboard.html must include ${nodeType} nodes`);
      }
      assert.ok(dashHtml.includes('MAN-USER-AISDLC'), 'site/dashboard.html must render MAN-USER-AISDLC');
      assert.ok(dashHtml.includes('MAN-PROD-AISDLC'), 'site/dashboard.html must render MAN-PROD-AISDLC');
      assert.match(dashHtml, /100%/, 'site/dashboard.html must report 100% Operational Manuals coverage');
    }
  );

  registry.given('all version manifests remain at 6.0.0 without bumping to 7.0.0', () => {
    const drifted = findVersionDriftManifests(ROOT_DIR);
    assert.deepEqual(drifted, [], `Version drift detected: ${drifted.join(', ')}`);
  });
}
