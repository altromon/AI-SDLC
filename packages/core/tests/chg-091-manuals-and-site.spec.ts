import { afterEach, describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  buildGraphElements,
  collectDashboardMetrics,
  renderDashboardHtml,
  verifyManuals,
} from '../src/index.js';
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
} from '../../../tests/steps/chg-091-helpers.js';

describe('CHG-091 Operational Manuals, Documentation Alignment & Site Dashboard', () => {
  const tmpDirs: string[] = [];

  afterEach(() => {
    while (tmpDirs.length > 0) {
      cleanupWorkspace(tmpDirs.pop());
    }
  });

  it('passes verifyManuals({ strict: true }) at 100% for root English manuals', () => {
    const userPath = path.join(ROOT_DIR, 'manuals', 'man-user-aisdlc.md');
    const prodPath = path.join(ROOT_DIR, 'manuals', 'man-prod-aisdlc.md');
    expect(fs.existsSync(userPath)).toBe(true);
    expect(fs.existsSync(prodPath)).toBe(true);

    const userParsed = parseMarkdownFrontmatter(userPath);
    const prodParsed = parseMarkdownFrontmatter(prodPath);
    expect(userParsed.fm.id).toBe('MAN-USER-AISDLC');
    expect(prodParsed.fm.id).toBe('MAN-PROD-AISDLC');
    expect(
      validateManualAgainstSchema(
        userParsed.fm,
        path.join(ROOT_DIR, 'schemas', 'manuals', 'user-manual.schema.json')
      )
    ).toEqual([]);
    expect(
      validateManualAgainstSchema(
        prodParsed.fm,
        path.join(ROOT_DIR, 'schemas', 'manuals', 'production-manual.schema.json')
      )
    ).toEqual([]);

    const res = verifyManuals({ rootDir: ROOT_DIR, strict: true });
    expect(res.success).toBe(true);
    expect(res.status).toBe('PASSED');
    expect(res.coverage.userCoveragePct).toBe(100);
    expect(res.coverage.productionCoveragePct).toBe(100);
    expect(res.violations).toEqual([]);
  });

  it('passes verifyManuals({ strict: true }) at 100% for Sentinel Core aligned with v6.0.0 / PDaC v0.3', () => {
    const sentinelRoot = path.join(ROOT_DIR, 'examples', 'sentinel-core');
    const res = verifyManuals({ rootDir: sentinelRoot, strict: true });
    expect(res.success).toBe(true);
    expect(res.status).toBe('PASSED');
    expect(res.coverage.userCoveragePct).toBe(100);
    expect(res.coverage.productionCoveragePct).toBe(100);

    for (const rel of [
      'examples/sentinel-core/manuals/MAN-USER-SENTINELCORE.md',
      'examples/sentinel-core/manuals/MAN-PROD-SENTINELCORE.md',
    ]) {
      const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf-8');
      expect(content).toMatch(/6\.0\.0/);
      expect(content).toMatch(/PDaC\s*v0\.3/i);
    }
  });

  it('documents all 58 canonical diagnostic codes (PRODUCT001-113 + AISDLC001-008) in manuals/man-user-aisdlc.md', () => {
    const extracted = extractImplementedDiagnosticCodes(ROOT_DIR);
    expect(extracted.length).toBe(58);
    expect(extracted).toEqual([...CANONICAL_58_CODES].sort());

    const userManual = fs.readFileSync(path.join(ROOT_DIR, 'manuals', 'man-user-aisdlc.md'), 'utf-8');
    expect(findMissingDiagnosticCodes(userManual, extracted)).toEqual([]);
  });

  it('aligns all 5 README.md files and process/09..11 with v7.1.0 and PDaC v0.3', () => {
    for (const rel of [...README_PATHS, ...PROCESS_GUIDE_PATHS]) {
      const content = fs.readFileSync(path.join(ROOT_DIR, rel), 'utf-8');
      expect(content, `${rel} should reference 7.1.0`).toMatch(/7\.1\.0/);
      expect(content, `${rel} should reference PDaC v0.3`).toMatch(/PDaC\s*v0\.3/i);
    }
  });

  it('updates site/index.html and site/dashboard.html with PDaC v0.3 nodes and 100% Operational Manuals coverage', () => {
    const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'site', 'index.html'), 'utf-8');
    expect(indexHtml).toMatch(/PDaC\s*v0\.3/i);
    expect(indexHtml).toMatch(/7\.1\.0/);
    expect(indexHtml).not.toMatch(/<title>AI-SDLC v5\.0/i);
    expect(indexHtml).not.toMatch(/What's New in v[67]\.[01]\.0/i);

    const dashHtml = fs.readFileSync(path.join(ROOT_DIR, 'site', 'dashboard.html'), 'utf-8');
    expect(dashHtml).toContain('domain-term');
    expect(dashHtml).toContain('domain-lifecycle');
    expect(dashHtml).toContain('structured-behaviour');
    expect(dashHtml).toContain('constraint');
    expect(dashHtml).toContain('MAN-USER-AISDLC');
    expect(dashHtml).toContain('MAN-PROD-AISDLC');
    expect(dashHtml).toMatch(/100%/);
  });

  it('enforces the 7.1.0 version consistency across all package manifests and .aisdlc.json', () => {
    expect(findVersionDriftManifests(ROOT_DIR)).toEqual([]);
  });

  it('fails closed in verifyManuals({ strict: true }) and dashboard when UC-* or CMP-* is omitted', () => {
    const tmpDir = createFailGuardWorkspace('chg-091-guard-', { omitUc: true, omitCmp: true });
    tmpDirs.push(tmpDir);

    const res = verifyManuals({ rootDir: tmpDir, strict: true });
    expect(res.success).toBe(false);
    expect(res.status).toBe('FAILED');
    expect(res.coverage.uncoveredUseCases).toContain('UC-001');
    expect(res.coverage.uncoveredComponents).toContain('CMP-001');
    expect(res.violations.length).toBeGreaterThan(0);

    const graphData = buildGraphElements(tmpDir);
    const metrics = collectDashboardMetrics(tmpDir);
    metrics.manuals = res;
    const html = renderDashboardHtml(graphData, metrics);
    expect(html).toContain('UC-001');
    expect(html).toContain('CMP-001');
  });
});
