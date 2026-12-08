import * as path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
  resetVerificationEvidence,
} from '../../packages/core/src/index.js';
import { registerSteps as registerFr08401 } from './fr-084-01-sb-lc-gherkin-compiler.steps.js';
import { registerSteps as registerFr08402 } from './fr-084-02-strict-gherkin-step-verification.steps.js';
import { registerSteps as registerFr08403 } from './fr-084-03-verification-evidence-emission-and-gate.steps.js';
import { registerSteps as registerFr08404 } from './fr-084-04-root-bdd-ci-wiring.steps.js';
import { registerSteps as registerLc083 } from './lc-083-pdac-lifecycle.steps.js';
import { registerSteps as registerLc084 } from './lc-084-verification-evidence-lifecycle.steps.js';
import { registerSteps as registerPriv08401 } from './priv-req-084-01-gherkin-evidence-and-diagnostic-minimization.steps.js';
import { registerSteps as registerSb083Fail1 } from './sb-083-fail-1.steps.js';
import { registerSteps as registerSb083Fail2 } from './sb-083-fail-2.steps.js';
import { registerSteps as registerSb083Fail3 } from './sb-083-fail-3.steps.js';
import { registerSteps as registerSb083Fail4 } from './sb-083-fail-4.steps.js';
import { registerSteps as registerSb083Valid } from './sb-083-pdac-validation.steps.js';
import { registerSteps as registerSb084Compile } from './sb-084-compile-and-verify-evidence.steps.js';
import { registerSteps as registerSb084Emit } from './sb-084-emit-verification-evidence.steps.js';
import { registerSteps as registerSb084Fail1 } from './sb-084-fail-1-sneak-path-and-compile-error.steps.js';
import { registerSteps as registerSb084Fail2 } from './sb-084-fail-2-undefined-step-aisdlc005.steps.js';
import { registerSteps as registerSb084Fail3 } from './sb-084-fail-3-stale-or-missing-evidence-aisdlc006.steps.js';
import { registerSteps as registerSb084Fail4 } from './sb-084-fail-4-root-bdd-missing-evidence.steps.js';
import { registerSteps as registerSec08401 } from './sec-req-084-01-safe-gherkin-compiler-and-polyglot-regex-hardening.steps.js';
import { registerSteps as registerSec08402 } from './sec-req-084-02-tamper-evident-verification-evidence-and-freshness-guard.steps.js';
import { registerSteps as registerSec08403 } from './sec-req-084-03-safe-bdd-execution-and-ci-gate-integrity.steps.js';
import { registerSteps as registerSpec084 } from './spec-chg-084-gherkin-sb-lc-compiler.steps.js';
import { registerSteps as registerUc084 } from './uc-084-gherkin-sb-lc-compiler.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const ROOT_BDD_SPECS: readonly BddSuiteSpec[] = [
  { id: 'LC-083-PDAC-LIFECYCLE', featureRel: 'tests/features/lc-083-pdac-lifecycle.feature', specRel: 'specs/product/lc-083-pdac-lifecycle.md', citationId: 'LC-083-PDAC-LIFECYCLE', register: registerLc083 },
  { id: 'LC-084-VERIFICATION-EVIDENCE-LIFECYCLE', featureRel: 'tests/features/lc-084-verification-evidence-lifecycle.feature', specRel: 'specs/product/lc-084-verification-evidence-lifecycle.md', citationId: 'LC-084-VERIFICATION-EVIDENCE-LIFECYCLE', register: registerLc084 },
  { id: 'SB-083-FAIL-1', featureRel: 'tests/features/sb-083-fail-1.feature', specRel: 'specs/product/sb-083-fail-1.md', citationId: 'SB-083-FAIL-1', register: registerSb083Fail1 },
  { id: 'SB-083-FAIL-2', featureRel: 'tests/features/sb-083-fail-2.feature', specRel: 'specs/product/sb-083-fail-2.md', citationId: 'SB-083-FAIL-2', register: registerSb083Fail2 },
  { id: 'SB-083-FAIL-3', featureRel: 'tests/features/sb-083-fail-3.feature', specRel: 'specs/product/sb-083-fail-3.md', citationId: 'SB-083-FAIL-3', register: registerSb083Fail3 },
  { id: 'SB-083-FAIL-4', featureRel: 'tests/features/sb-083-fail-4.feature', specRel: 'specs/product/sb-083-fail-4.md', citationId: 'SB-083-FAIL-4', register: registerSb083Fail4 },
  { id: 'SB-083-PDAC-VALIDATION', featureRel: 'tests/features/sb-083-pdac-validation.feature', specRel: 'specs/product/sb-083-pdac-validation.md', citationId: 'SB-083-PDAC-VALIDATION', register: registerSb083Valid },
  { id: 'SB-084-COMPILE-AND-VERIFY-EVIDENCE', featureRel: 'tests/features/sb-084-compile-and-verify-evidence.feature', specRel: 'specs/product/sb-084-compile-and-verify-evidence.md', citationId: 'SB-084-COMPILE-AND-VERIFY-EVIDENCE', register: registerSb084Compile },
  { id: 'SB-084-EMIT-VERIFICATION-EVIDENCE', featureRel: 'tests/features/sb-084-emit-verification-evidence.feature', specRel: 'specs/product/sb-084-emit-verification-evidence.md', citationId: 'SB-084-EMIT-VERIFICATION-EVIDENCE', register: registerSb084Emit },
  { id: 'SB-084-FAIL-1-SNEAK-PATH-AND-COMPILE-ERROR', featureRel: 'tests/features/sb-084-fail-1-sneak-path-and-compile-error.feature', specRel: 'specs/product/sb-084-fail-1-sneak-path-and-compile-error.md', citationId: 'SB-084-FAIL-1-SNEAK-PATH-AND-COMPILE-ERROR', register: registerSb084Fail1 },
  { id: 'SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005', featureRel: 'tests/features/sb-084-fail-2-undefined-step-aisdlc005.feature', specRel: 'specs/product/sb-084-fail-2-undefined-step-aisdlc005.md', citationId: 'SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005', register: registerSb084Fail2 },
  { id: 'SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006', featureRel: 'tests/features/sb-084-fail-3-stale-or-missing-evidence-aisdlc006.feature', specRel: 'specs/product/sb-084-fail-3-stale-or-missing-evidence-aisdlc006.md', citationId: 'SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006', register: registerSb084Fail3 },
  { id: 'SB-084-FAIL-4-ROOT-BDD-MISSING-EVIDENCE', featureRel: 'tests/features/sb-084-fail-4-root-bdd-missing-evidence.feature', specRel: 'specs/product/sb-084-fail-4-root-bdd-missing-evidence.md', citationId: 'SB-084-FAIL-4-ROOT-BDD-MISSING-EVIDENCE', register: registerSb084Fail4 },
  { id: 'FR-084-01-SB-LC-GHERKIN-COMPILER', featureRel: 'tests/features/fr-084-01-sb-lc-gherkin-compiler.feature', specRel: 'specs/product/fr-084-01-sb-lc-gherkin-compiler.md', citationId: 'FR-084-01-SB-LC-GHERKIN-COMPILER', register: registerFr08401 },
  { id: 'FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION', featureRel: 'tests/features/fr-084-02-strict-gherkin-step-verification.feature', specRel: 'specs/product/fr-084-02-strict-gherkin-step-verification.md', citationId: 'FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION', register: registerFr08402 },
  { id: 'FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE', featureRel: 'tests/features/fr-084-03-verification-evidence-emission-and-gate.feature', specRel: 'specs/product/fr-084-03-verification-evidence-emission-and-gate.md', citationId: 'FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE', register: registerFr08403 },
  { id: 'FR-084-04-ROOT-BDD-CI-WIRING', featureRel: 'tests/features/fr-084-04-root-bdd-ci-wiring.feature', specRel: 'specs/product/fr-084-04-root-bdd-ci-wiring.md', citationId: 'FR-084-04-ROOT-BDD-CI-WIRING', register: registerFr08404 },
  { id: 'SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING', featureRel: 'tests/features/security/sec-req-084-01-safe-gherkin-compiler-and-polyglot-regex-hardening.feature', register: registerSec08401 },
  { id: 'SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD', featureRel: 'tests/features/security/sec-req-084-02-tamper-evident-verification-evidence-and-freshness-guard.feature', register: registerSec08402 },
  { id: 'SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY', featureRel: 'tests/features/security/sec-req-084-03-safe-bdd-execution-and-ci-gate-integrity.feature', register: registerSec08403 },
  { id: 'PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION', featureRel: 'tests/features/privacy/priv-req-084-01-gherkin-evidence-and-diagnostic-minimization.feature', register: registerPriv08401 },
  { id: 'UC-084-GHERKIN-SB-LC-COMPILER', featureRel: 'tests/features/uc-084-gherkin-sb-lc-compiler.feature', register: registerUc084 },
  { id: 'SPEC-CHG-084-GHERKIN-SB-LC-COMPILER', featureRel: 'tests/features/spec-chg-084-gherkin-sb-lc-compiler.feature', register: registerSpec084 },
];

async function executeAndRecordSpec(spec: BddSuiteSpec): Promise<void> {
  const registry = new BddStepRegistry();
  spec.register(registry);
  const report = await executeBddFeature(path.join(ROOT_DIR, spec.featureRel), registry, { rootDir: ROOT_DIR });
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
      runId: 'chg-084-root-bdd',
      results: [
        {
          'test-id': `BDD-${spec.id}`,
          level: 'integration',
          outcome: 'passed',
          citations: [{ id: spec.citationId, digest: contentDigestFile(path.join(ROOT_DIR, spec.specRel)) }],
        },
      ],
    });
  }
}

describe('CHG-084 Root Executable BDD Suite', () => {
  beforeAll(() => {
    resetVerificationEvidence(path.join(ROOT_DIR, EVIDENCE_REL), { rootDir: ROOT_DIR });
  });

  for (const spec of ROOT_BDD_SPECS) {
    it(`executes ${spec.id} and emits fresh verification evidence`, async () => {
      await executeAndRecordSpec(spec);
    });
  }
});
