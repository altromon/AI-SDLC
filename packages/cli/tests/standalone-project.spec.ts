/**
 * Cites: FR-025-STRUCTURED-JSON-VERIFY-001, FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001
 * Tag: @FR-025-STRUCTURED-JSON-VERIFY-001 @FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildVerificationEvidence, contentDigestFile, writeVerificationEvidence } from '@aisdlc/core';
import { runGherkinExtract } from '../src/commands/gherkin.js';
import {
  runVerifyAll,
  runVerifyGovernance,
  runVerifyLicenses,
  runVerifyPdac,
  runVerifyQuality,
  runVerifyTesting,
  runVerifyTraceability,
} from '../src/commands/verify.js';

describe('Standalone Unknown Project End-to-End Suite', () => {
  const tempProjectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-standalone-'));
  const examplesDir = path.join(process.cwd(), 'examples', 'sentinel-core');

  beforeAll(() => {
    if (fs.existsSync(tempProjectDir)) {
      fs.rmSync(tempProjectDir, { recursive: true, force: true });
    }
    fs.mkdirSync(tempProjectDir, { recursive: true });

    // 1. Copy policies and strict coding rules
    fs.copyFileSync(
      path.join(examplesDir, 'quality-policy.yaml'),
      path.join(tempProjectDir, 'quality-policy.yaml')
    );
    fs.copyFileSync(
      path.join(examplesDir, 'license-policy.yaml'),
      path.join(tempProjectDir, 'license-policy.yaml')
    );
    fs.copyFileSync(
      path.join(examplesDir, 'ruff.toml'),
      path.join(tempProjectDir, 'ruff.toml')
    );
    fs.copyFileSync(
      path.join(examplesDir, 'mypy.ini'),
      path.join(tempProjectDir, 'mypy.ini')
    );
    fs.copyFileSync(
      path.join(examplesDir, 'pdac-v5-ratchet.json'),
      path.join(tempProjectDir, 'pdac-v5-ratchet.json')
    );

    // 2. Copy product, security, architecture, compliance to root of temp project
    fs.cpSync(path.join(examplesDir, 'product'), path.join(tempProjectDir, 'product'), { recursive: true });
    fs.cpSync(path.join(examplesDir, 'security'), path.join(tempProjectDir, 'security'), { recursive: true });
    fs.cpSync(path.join(examplesDir, 'architecture'), path.join(tempProjectDir, 'architecture'), { recursive: true });
    fs.cpSync(path.join(examplesDir, 'compliance'), path.join(tempProjectDir, 'compliance'), { recursive: true });

    // 3. Copy src and tests to root of temp project
    fs.cpSync(path.join(examplesDir, 'src'), path.join(tempProjectDir, 'src'), { recursive: true });
    fs.cpSync(path.join(examplesDir, 'tests'), path.join(tempProjectDir, 'tests'), { recursive: true });

    // 4. Provide a compliant coverage summary for STRICT quality gate verification
    fs.mkdirSync(path.join(tempProjectDir, 'coverage'), { recursive: true });
    fs.writeFileSync(
      path.join(tempProjectDir, 'coverage', 'coverage-summary.json'),
      JSON.stringify({ total: { lines: { pct: 92 }, branches: { pct: 88 }, functions: { pct: 95 } } }),
      'utf-8'
    );

    // 4. Deploy change spec to standard active SDD path: specs/changes/active/chg-001-telemetry-ingestion
    const activeSpecsDest = path.join(tempProjectDir, 'specs', 'changes', 'active', 'chg-001-telemetry-ingestion');
    fs.mkdirSync(path.dirname(activeSpecsDest), { recursive: true });
    fs.cpSync(path.join(examplesDir, 'specs', 'changes', 'completed', 'chg-001-telemetry-ingestion'), activeSpecsDest, { recursive: true });

    // 5. Seed compliant structured-behaviour + step bindings + verification-evidence.json for STRICT gates
    const sbPath = path.join(tempProjectDir, 'product', 'SB-TELEMETRY-001.md');
    fs.writeFileSync(
      sbPath,
      [
        '---',
        'id: SB-TELEMETRY-001',
        'type: structured-behaviour',
        'title: Telemetry Stream Nominal',
        'status: active',
        'illustrates: [UC-STREAM-TELEMETRY]',
        'given:',
        '  - telemetry stream is connected',
        'when: telemetry packet arrives',
        'then:',
        '  - packet is ingested',
        '---',
        '## Intent',
        '[COVERS: NOMINAL]',
        '',
        '## Boundaries',
        'Nominal.',
        '',
      ].join('\n'),
      'utf-8'
    );
    fs.mkdirSync(path.join(tempProjectDir, 'tests', 'steps'), { recursive: true });
    fs.writeFileSync(
      path.join(tempProjectDir, 'tests', 'steps', 'sb-telemetry-001.steps.ts'),
      [
        "import { BddStepRegistry } from '@aisdlc/core';",
        'export function registerSteps(registry: BddStepRegistry): void {',
        "  let ingested = false;",
        "  registry.given('telemetry stream is connected', () => { ingested = false; });",
        "  registry.when('telemetry packet arrives', () => { ingested = true; });",
        "  registry.then('packet is ingested', () => { expect(ingested).toBe(true); });",
        '}',
        '',
      ].join('\n'),
      'utf-8'
    );
    const sbCitations = [
      { id: 'SB-TELEMETRY-001', digest: contentDigestFile(sbPath) },
      ...fs.readdirSync(path.join(tempProjectDir, 'product'))
        .filter((f) => /^(sb|lc)-.+\.md$/i.test(f) && f !== 'SB-TELEMETRY-001.md')
        .map((f) => {
          const full = path.join(tempProjectDir, 'product', f);
          const m = fs.readFileSync(full, 'utf8').match(/^id:\s*([^\r\n]+)/m);
          return { id: m ? m[1].trim() : f.replace(/\.md$/i, ''), digest: contentDigestFile(full) };
        }),
    ];
    const archCitations = [
      'architecture/06_runtime_view.md',
      'architecture/08_security_concept.md',
      'architecture/09_decisions/ADR-001-WEBSOCKET-STACK.md',
      'architecture/components/CMP-TELEMETRY-INGEST.md',
    ].map((rel) => {
      const full = path.join(tempProjectDir, rel);
      const m = fs.readFileSync(full, 'utf8').match(/^id:\s*([^\r\n]+)/m);
      return { id: m ? m[1].trim() : rel, digest: contentDigestFile(full) };
    });
    const evidenceDoc = buildVerificationEvidence({
      rootDir: tempProjectDir,
      results: [
        {
          'test-id': 'standalone-sb-001',
          level: 'integration',
          outcome: 'passed',
          citations: [...sbCitations, ...archCitations],
        },
      ],
    });
    writeVerificationEvidence(evidenceDoc, path.join(tempProjectDir, 'reports', 'verification-evidence.json'), {
      rootDir: tempProjectDir,
    });

    // 6. Regenerate .feature files from the standalone's own Markdown: the copied banners embed
    //    the 'examples/...' origin path, which no longer exists in a standalone project.
    runGherkinExtract({ root: tempProjectDir, silent: true });
  });

  afterAll(() => {
    if (fs.existsSync(tempProjectDir)) {
      fs.rmSync(tempProjectDir, { recursive: true, force: true });
    }
  });

  it('should confirm that the standalone project has NO examples/ folder', () => {
    expect(fs.existsSync(path.join(tempProjectDir, 'examples'))).toBe(false);
    expect(fs.existsSync(path.join(tempProjectDir, 'product'))).toBe(true);
    expect(fs.existsSync(path.join(tempProjectDir, 'security'))).toBe(true);
    expect(fs.existsSync(path.join(tempProjectDir, 'architecture'))).toBe(true);
    expect(fs.existsSync(path.join(tempProjectDir, 'compliance', 'license-manifest.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(tempProjectDir, 'src'))).toBe(true);
    expect(fs.existsSync(path.join(tempProjectDir, 'tests'))).toBe(true);
  });

  it('should verify quality gate on standalone project', () => {
    const passed = runVerifyQuality({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should verify 360 traceability on standalone project', () => {
    const passed = runVerifyTraceability({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should verify tasks governance on standalone project', () => {
    const passed = runVerifyGovernance({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should verify testing coverage on standalone project', () => {
    const passed = runVerifyTesting({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should verify license compliance on standalone project', () => {
    const passed = runVerifyLicenses({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should verify PDaC graph without drift on standalone project', () => {
    const passed = runVerifyPdac({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should execute full verification suite (verify all) on standalone project successfully', () => {
    const passed = runVerifyAll({ root: tempProjectDir, silent: true });
    expect(passed).toBe(true);
  });

  it('should extract gherkin features on standalone project', () => {
    const passed = runGherkinExtract({ root: tempProjectDir, all: true });
    expect(passed).toBe(true);
  });
});
