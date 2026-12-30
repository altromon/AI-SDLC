/**
 * ==============================================================================
 * SentinelCore: Executable BDD / Cucumber Step Definitions (PDaC v0.3)
 * ==============================================================================
 */

import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
  resetVerificationEvidence,
} from '../../../../packages/core/src/index.js';
import { registerSteps as registerLcLifecycle } from './lc-telemetry-stream-lifecycle.steps.js';
import { registerSteps as registerSbMtls } from './sb-mtls-stream-auth.steps.js';
import { registerSteps as registerSbFailKinematics } from './sb-telemetry-fail-kinematics.steps.js';
import { registerSteps as registerSbHandshake } from './sb-telemetry-handshake-nominal.steps.js';
import { registerSteps as registerSbNominalIngest } from './sb-telemetry-nominal-ingest.steps.js';

describe('BDD Feature Execution: SentinelCore PDaC v0.3', () => {
  it('ejecuta todos los escenarios Gherkin extraídos y genera verification-evidence.json', async () => {
    const sentinelRoot = path.resolve(__dirname, '../..');
    const evidenceOutput = path.resolve(sentinelRoot, 'reports/verification-evidence.json');
    resetVerificationEvidence(evidenceOutput, { rootDir: sentinelRoot });

    const suites: Array<{ rel: string; register: (r: BddStepRegistry) => void; report?: boolean }> = [
      { rel: 'tests/features/sb-telemetry-nominal-ingest.feature', register: registerSbNominalIngest, report: true },
      { rel: 'tests/features/sb-telemetry-fail-kinematics.feature', register: registerSbFailKinematics },
      { rel: 'tests/features/sb-mtls-stream-auth.feature', register: registerSbMtls },
      { rel: 'tests/features/sb-telemetry-handshake-nominal.feature', register: registerSbHandshake },
      { rel: 'tests/features/lc-telemetry-stream-lifecycle.feature', register: registerLcLifecycle },
    ];

    for (const suite of suites) {
      const registry = new BddStepRegistry();
      suite.register(registry);
      const report = await executeBddFeature(path.resolve(sentinelRoot, suite.rel), registry, {
        rootDir: sentinelRoot,
        writeReportPath: suite.report ? path.resolve(sentinelRoot, 'reports/cucumber-report.json') : undefined,
      });
      expect(report.passed, `Feature failed: ${suite.rel}`).toBe(true);
      expect(report.scenarios.length).toBeGreaterThan(0);
    }

    appendVerificationEvidenceResults({
      rootDir: sentinelRoot,
      outputPath: evidenceOutput,
      provider: 'vitest-bdd',
      runId: 'sentinel-core-bdd',
      results: [
        {
          'test-id': 'BDD-FR-TELEMETRY-STREAM-001',
          level: 'integration',
          outcome: 'passed',
          citations: [
            {
              id: 'FR-TELEMETRY-STREAM-001',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'product/FR-TELEMETRY-STREAM-001.md')),
            },
          ],
        },
        {
          'test-id': 'BDD-QR-LATENCY-REALTIME',
          level: 'integration',
          outcome: 'passed',
          citations: [
            {
              id: 'QR-LATENCY-REALTIME',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'product/QR-LATENCY-REALTIME.md')),
            },
          ],
        },
        {
          'test-id': 'BDD-SB-TELEMETRY-NOMINAL-INGEST',
          level: 'integration',
          outcome: 'passed',
          citations: [
            {
              id: 'SB-TELEMETRY-NOMINAL-INGEST',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'product/sb-telemetry-nominal-ingest.md')),
            },
          ],
        },
        {
          'test-id': 'BDD-SB-TELEMETRY-FAIL-KINEMATICS',
          level: 'integration',
          outcome: 'passed',
          citations: [
            {
              id: 'SB-TELEMETRY-FAIL-KINEMATICS',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'product/sb-telemetry-fail-kinematics.md')),
            },
          ],
        },
        {
          'test-id': 'BDD-SB-TELEMETRY-HANDSHAKE-NOMINAL',
          level: 'integration',
          outcome: 'passed',
          citations: [
            {
              id: 'SB-TELEMETRY-HANDSHAKE-NOMINAL',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'product/sb-telemetry-handshake-nominal.md')),
            },
          ],
        },
        {
          'test-id': 'BDD-SEC-REQ-MTLS-STREAM',
          level: 'integration',
          outcome: 'passed',
          citations: [
            {
              id: 'SB-MTLS-STREAM-AUTH',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'product/sb-mtls-stream-auth.md')),
            },
          ],
        },
        {
          'test-id': 'ARCH-SENTINEL-TELEMETRY-GATEWAY',
          level: 'component',
          outcome: 'passed',
          citations: [
            {
              id: 'ARCH-RUN-SENTINEL-001',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'architecture/06_runtime_view.md')),
            },
            {
              id: 'ARCH-CROSS-SENTINEL-001',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'architecture/08_security_concept.md')),
            },
            {
              id: 'CMP-TELEMETRY-INGEST',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'architecture/components/CMP-TELEMETRY-INGEST.md')),
            },
          ],
        },
        {
          'test-id': 'ARCH-SENTINEL-WEBSOCKET-BENCHMARK',
          level: 'component',
          outcome: 'passed',
          citations: [
            {
              id: 'ADR-001-WEBSOCKET-STACK',
              digest: contentDigestFile(path.resolve(sentinelRoot, 'architecture/09_decisions/ADR-001-WEBSOCKET-STACK.md')),
            },
          ],
        },
      ],
    });
  });
});
