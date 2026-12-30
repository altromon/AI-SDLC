/**
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001, SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE, SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS, SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY, PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
 */
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerPriv09801 } from './priv-req-098-01-arch-verification-diagnostic-and-evidence-minimization.steps.js';
import { registerSteps as registerSb098Fail } from './sb-098-fail-architecture-verification-gaps.steps.js';
import { registerSteps as registerSb098Nominal } from './sb-098-nominal-architecture-verification-coverage.steps.js';
import { registerSteps as registerSec09801 } from './sec-req-098-01-safe-arch-verification-confinement-and-boundary-integrity.steps.js';
import { registerSteps as registerSpec098 } from './spec-chg-098-architecture-verification-coverage.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_098_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE',
    featureRel: 'tests/features/sb-098-nominal-architecture-verification-coverage.feature',
    specRel: 'specs/product/sb-098-nominal-architecture-verification-coverage.md',
    citationId: 'SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE',
    register: registerSb098Nominal,
  },
  {
    id: 'SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS',
    featureRel: 'tests/features/sb-098-fail-architecture-verification-gaps.feature',
    specRel: 'specs/product/sb-098-fail-architecture-verification-gaps.md',
    citationId: 'SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS',
    register: registerSb098Fail,
  },
  {
    id: 'SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY',
    featureRel: 'tests/features/security/sec-req-098-01-safe-arch-verification-confinement-and-boundary-integrity.feature',
    specRel: 'specs/security/requirements/sec-req-098-01-safe-arch-verification-confinement-and-boundary-integrity.md',
    citationId: 'SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY',
    register: registerSec09801,
  },
  {
    id: 'PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION',
    featureRel: 'tests/features/privacy/priv-req-098-01-arch-verification-diagnostic-and-evidence-minimization.feature',
    specRel: 'specs/privacy/requirements/priv-req-098-01-arch-verification-diagnostic-and-evidence-minimization.md',
    citationId: 'PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION',
    register: registerPriv09801,
  },
  {
    id: 'SPEC-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE',
    featureRel: 'tests/features/spec-chg-098-architecture-verification-coverage.feature',
    register: registerSpec098,
  },
];

describe('CHG-098 Root Executable BDD Suite', () => {
  for (const spec of CHG_098_BDD_SPECS) {
    it(`executes ${spec.id}`, async () => {
      const registry = new BddStepRegistry();
      spec.register(registry);
      const report = await executeBddFeature(path.join(ROOT_DIR, spec.featureRel), registry, {
        rootDir: ROOT_DIR,
      });
      const failed = report.scenarios
        .filter((s) => s.status !== 'passed')
        .map((s) => ({ name: s.name, steps: s.steps.filter((st) => st.status !== 'passed') }));
      expect(report.passed, JSON.stringify(failed)).toBe(true);
      expect(report.scenarios.length).toBeGreaterThan(0);
      expect(report.scenarios.every((s) => s.status === 'passed')).toBe(true);

      if (spec.citationId && spec.specRel) {
        appendVerificationEvidenceResults({
          rootDir: ROOT_DIR,
          outputPath: path.join(ROOT_DIR, EVIDENCE_REL),
          provider: 'vitest-bdd',
          runId: 'chg-098-root-bdd',
          results: [
            {
              'test-id': `BDD-${spec.id}`,
              level: 'integration',
              outcome: 'passed',
              citations: [
                { id: spec.citationId, digest: contentDigestFile(path.join(ROOT_DIR, spec.specRel)) },
              ],
            },
          ],
        });
      }
    });
  }
});
