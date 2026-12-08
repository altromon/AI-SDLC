import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerSb086Fail1 } from './sb-086-fail-1-mutation-score-regression-aisdlc007.steps.js';
import { registerSteps as registerSb086Fail2 } from './sb-086-fail-2-missing-or-invalid-mutation-report.steps.js';
import { registerSteps as registerSb086Fail3 } from './sb-086-fail-3-license-violation-or-baseline-write-error.steps.js';
import { registerSteps as registerSb086Nominal } from './sb-086-nominal-mutation-gate-pass-and-baseline.steps.js';
import { registerSteps as registerSec08601 } from './sec-req-086-01-safe-mutation-execution-and-path-confinement.steps.js';
import { registerSteps as registerSpec086 } from './spec-chg-086.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_086_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE',
    featureRel: 'tests/features/sb-086-nominal-mutation-gate-pass-and-baseline.feature',
    specRel: 'specs/product/sb-086-nominal-mutation-gate-pass-and-baseline.md',
    citationId: 'SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE',
    register: registerSb086Nominal,
  },
  {
    id: 'SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007',
    featureRel: 'tests/features/sb-086-fail-1-mutation-score-regression-aisdlc007.feature',
    specRel: 'specs/product/sb-086-fail-1-mutation-score-regression-aisdlc007.md',
    citationId: 'SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007',
    register: registerSb086Fail1,
  },
  {
    id: 'SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT',
    featureRel: 'tests/features/sb-086-fail-2-missing-or-invalid-mutation-report.feature',
    specRel: 'specs/product/sb-086-fail-2-missing-or-invalid-mutation-report.md',
    citationId: 'SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT',
    register: registerSb086Fail2,
  },
  {
    id: 'SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR',
    featureRel: 'tests/features/sb-086-fail-3-license-violation-or-baseline-write-error.feature',
    specRel: 'specs/product/sb-086-fail-3-license-violation-or-baseline-write-error.md',
    citationId: 'SB-086-FAIL-3-LICENSE-VIOLATION-OR-BASELINE-WRITE-ERROR',
    register: registerSb086Fail3,
  },
  {
    id: 'SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT',
    featureRel: 'tests/features/security/sec-req-086-01-safe-mutation-execution-and-path-confinement.feature',
    specRel: 'specs/security/requirements/sec-req-086-01-safe-mutation-execution-and-path-confinement.md',
    citationId: 'SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT',
    register: registerSec08601,
  },
  {
    id: 'SPEC-CHG-086',
    featureRel: 'tests/features/spec-chg-086.feature',
    register: registerSpec086,
  },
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
      runId: 'chg-086-root-bdd',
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

describe('CHG-086 Root Executable BDD Suite', () => {
  for (const spec of CHG_086_BDD_SPECS) {
    it(`executes ${spec.id} and emits fresh verification evidence`, async () => {
      await executeAndRecordSpec(spec);
    });
  }
});
