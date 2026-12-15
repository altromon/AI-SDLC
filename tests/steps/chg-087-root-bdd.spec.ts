import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BddStepRegistry,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerSb087Fail1 } from './sb-087-fail-1-per-engine-regression.steps.js';
import { registerSteps as registerSb087Fail2 } from './sb-087-fail-2-missing-engine-tool.steps.js';
import { registerSteps as registerSb087Fail3 } from './sb-087-fail-3-malformed-engine-report.steps.js';
import { registerSteps as registerSb087NominalOverride } from './sb-087-nominal-engine-override.steps.js';
import { registerSteps as registerSb087NominalNorm } from './sb-087-nominal-engine-report-normalization.steps.js';
import { registerSteps as registerSb087NominalLegacy } from './sb-087-nominal-legacy-mutation-baseline-compat.steps.js';
import { registerSteps as registerSb087NominalMulti } from './sb-087-nominal-multi-engine-per-engine-ratchet.steps.js';
import { registerSteps as registerSec08701 } from './sec-req-087-01-safe-polyglot-runner-execution-and-confinement.steps.js';
import { registerSteps as registerSec08702 } from './sec-req-087-02-safe-polyglot-report-parsing-and-per-engine-ratchet.steps.js';
import { registerSteps as registerSpec087 } from './spec-chg-087.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');

const CHG_087_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION',
    featureRel: 'tests/features/sb-087-nominal-engine-report-normalization.feature',
    register: registerSb087NominalNorm,
  },
  {
    id: 'SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET',
    featureRel: 'tests/features/sb-087-nominal-multi-engine-per-engine-ratchet.feature',
    register: registerSb087NominalMulti,
  },
  {
    id: 'SB-087-NOMINAL-ENGINE-OVERRIDE',
    featureRel: 'tests/features/sb-087-nominal-engine-override.feature',
    register: registerSb087NominalOverride,
  },
  {
    id: 'SB-087-NOMINAL-LEGACY-MUTATION-BASELINE-COMPAT',
    featureRel: 'tests/features/sb-087-nominal-legacy-mutation-baseline-compat.feature',
    register: registerSb087NominalLegacy,
  },
  {
    id: 'SB-087-FAIL-1-PER-ENGINE-REGRESSION',
    featureRel: 'tests/features/sb-087-fail-1-per-engine-regression.feature',
    register: registerSb087Fail1,
  },
  {
    id: 'SB-087-FAIL-2-MISSING-ENGINE-TOOL',
    featureRel: 'tests/features/sb-087-fail-2-missing-engine-tool.feature',
    register: registerSb087Fail2,
  },
  {
    id: 'SB-087-FAIL-3-MALFORMED-ENGINE-REPORT',
    featureRel: 'tests/features/sb-087-fail-3-malformed-engine-report.feature',
    register: registerSb087Fail3,
  },
  {
    id: 'SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT',
    featureRel: 'tests/features/security/sec-req-087-01-safe-polyglot-runner-execution-and-confinement.feature',
    register: registerSec08701,
  },
  {
    id: 'SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET',
    featureRel: 'tests/features/security/sec-req-087-02-safe-polyglot-report-parsing-and-per-engine-ratchet.feature',
    register: registerSec08702,
  },
  {
    id: 'SPEC-CHG-087',
    featureRel: 'tests/features/spec-chg-087.feature',
    register: registerSpec087,
  },
];

describe('CHG-087 Root Executable BDD Suite', () => {
  for (const spec of CHG_087_BDD_SPECS) {
    it(`executes ${spec.id}`, async () => {
      const registry = new BddStepRegistry();
      spec.register(registry);
      const report = await executeBddFeature(path.join(ROOT_DIR, spec.featureRel), registry, { rootDir: ROOT_DIR });
      const failed = report.scenarios
        .filter((s) => s.status !== 'passed')
        .map((s) => ({ name: s.name, steps: s.steps.filter((st) => st.status !== 'passed') }));
      expect(report.passed, JSON.stringify(failed)).toBe(true);
      expect(report.scenarios.length).toBeGreaterThan(0);
    });
  }
});
