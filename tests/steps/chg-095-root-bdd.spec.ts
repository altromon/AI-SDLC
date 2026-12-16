/**
 * Cites: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001, SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION, SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
 */
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerSb095Nominal } from './sb-095-nominal-output-token-optimization.steps.js';
import { registerSteps as registerSb095Fail1 } from './sb-095-fail-1-unscoped-or-bloated-artifacts.steps.js';
import { registerSteps as registerSpec095 } from './spec-chg-095-output-token-optimization.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_095_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION',
    featureRel: 'tests/features/sb-095-nominal-output-token-optimization.feature',
    specRel: 'specs/product/sb-095-nominal-output-token-optimization.md',
    citationId: 'SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION',
    register: registerSb095Nominal,
  },
  {
    id: 'SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS',
    featureRel: 'tests/features/sb-095-fail-1-unscoped-or-bloated-artifacts.feature',
    specRel: 'specs/product/sb-095-fail-1-unscoped-or-bloated-artifacts.md',
    citationId: 'SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS',
    register: registerSb095Fail1,
  },
  {
    id: 'SPEC-CHG-095-OUTPUT-TOKEN-OPTIMIZATION',
    featureRel: 'tests/features/spec-chg-095-output-token-optimization.feature',
    register: registerSpec095,
  },
];

describe('CHG-095 Root Executable BDD Suite', () => {
  for (const spec of CHG_095_BDD_SPECS) {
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

      if (spec.citationId && spec.specRel) {
        appendVerificationEvidenceResults({
          rootDir: ROOT_DIR,
          outputPath: path.join(ROOT_DIR, EVIDENCE_REL),
          provider: 'vitest-bdd',
          runId: 'chg-095-root-bdd',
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
