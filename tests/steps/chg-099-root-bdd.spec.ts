/**
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001, SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION, SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS, SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE, PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
 */
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerPriv09901 } from './priv-req-099-01-test-quality-diagnostic-minimization.steps.js';
import { registerSteps as registerSb099Fail } from './sb-099-fail-vacuous-and-tautological-tests.steps.js';
import { registerSteps as registerSb099Nominal } from './sb-099-nominal-polyglot-test-quality-verification.steps.js';
import { registerSteps as registerSec09901 } from './sec-req-099-01-safe-test-quality-confinement-and-evasion-resistance.steps.js';
import { registerSteps as registerSpec099 } from './spec-chg-099-ast-anti-vacuous-test-gate.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_099_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION',
    featureRel: 'tests/features/sb-099-nominal-polyglot-test-quality-verification.feature',
    specRel: 'specs/product/sb-099-nominal-polyglot-test-quality-verification.md',
    citationId: 'SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION',
    register: registerSb099Nominal,
  },
  {
    id: 'SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS',
    featureRel: 'tests/features/sb-099-fail-vacuous-and-tautological-tests.feature',
    specRel: 'specs/product/sb-099-fail-vacuous-and-tautological-tests.md',
    citationId: 'SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS',
    register: registerSb099Fail,
  },
  {
    id: 'SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE',
    featureRel: 'tests/features/security/sec-req-099-01-safe-test-quality-confinement-and-evasion-resistance.feature',
    specRel: 'specs/security/requirements/sec-req-099-01-safe-test-quality-confinement-and-evasion-resistance.md',
    citationId: 'SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE',
    register: registerSec09901,
  },
  {
    id: 'PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION',
    featureRel: 'tests/features/privacy/priv-req-099-01-test-quality-diagnostic-minimization.feature',
    specRel: 'specs/privacy/requirements/priv-req-099-01-test-quality-diagnostic-minimization.md',
    citationId: 'PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION',
    register: registerPriv09901,
  },
  {
    id: 'SPEC-CHG-099-AST-ANTI-VACUOUS-TEST-GATE',
    featureRel: 'tests/features/spec-chg-099-ast-anti-vacuous-test-gate.feature',
    register: registerSpec099,
  },
];

describe('CHG-099 Root Executable BDD Suite', () => {
  for (const spec of CHG_099_BDD_SPECS) {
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
          runId: 'chg-099-root-bdd',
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
