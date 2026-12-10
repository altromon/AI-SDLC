import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  BddStepRegistry,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerSb089Nominal } from './sb-089-nominal-pr-lifecycle-sync.steps.js';
import { registerSteps as registerSb089Fail1 } from './sb-089-fail-1-pr-lifecycle-sync-guard.steps.js';
import { registerSteps as registerSpec089 } from './spec-chg-089-pr-lifecycle-handoff-template.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');

const CHG_089_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-089-NOMINAL-PR-LIFECYCLE-SYNC',
    featureRel: 'tests/features/sb-089-nominal-pr-lifecycle-sync.feature',
    register: registerSb089Nominal,
  },
  {
    id: 'SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD',
    featureRel: 'tests/features/sb-089-fail-1-pr-lifecycle-sync-guard.feature',
    register: registerSb089Fail1,
  },
  {
    id: 'SPEC-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
    featureRel: 'tests/features/spec-chg-089-pr-lifecycle-handoff-template.feature',
    register: registerSpec089,
  },
];

describe('CHG-089 Root Executable BDD Suite', () => {
  for (const spec of CHG_089_BDD_SPECS) {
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
