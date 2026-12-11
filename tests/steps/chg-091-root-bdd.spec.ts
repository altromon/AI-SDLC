import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerSb091Nominal } from './sb-091-nominal-manuals-and-site.steps.js';
import { registerSteps as registerSb091Fail1 } from './sb-091-fail-1-manuals-coverage-guard.steps.js';
import { registerSteps as registerSpec091 } from './spec-chg-091-operational-manuals-and-site.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_091_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-091-NOMINAL-MANUALS-AND-SITE',
    featureRel: 'tests/features/sb-091-nominal-manuals-and-site.feature',
    specRel: 'specs/product/sb-091-nominal-manuals-and-site.md',
    citationId: 'SB-091-NOMINAL-MANUALS-AND-SITE',
    register: registerSb091Nominal,
  },
  {
    id: 'SB-091-FAIL-1-MANUALS-COVERAGE-GUARD',
    featureRel: 'tests/features/sb-091-fail-1-manuals-coverage-guard.feature',
    specRel: 'specs/product/sb-091-fail-1-manuals-coverage-guard.md',
    citationId: 'SB-091-FAIL-1-MANUALS-COVERAGE-GUARD',
    register: registerSb091Fail1,
  },
  {
    id: 'SPEC-CHG-091-OPERATIONAL-MANUALS-AND-SITE',
    featureRel: 'tests/features/spec-chg-091-operational-manuals-and-site.feature',
    register: registerSpec091,
  },
];

describe('CHG-091 Root Executable BDD Suite', () => {
  for (const spec of CHG_091_BDD_SPECS) {
    it(`executes ${spec.id}`, async () => {
      const registry = new BddStepRegistry();
      spec.register(registry);
      const report = await executeBddFeature(path.join(ROOT_DIR, spec.featureRel), registry, { rootDir: ROOT_DIR });
      const failed = report.scenarios
        .filter((s) => s.status !== 'passed')
        .map((s) => ({ name: s.name, steps: s.steps.filter((st) => st.status !== 'passed') }));
      expect(report.passed, JSON.stringify(failed)).toBe(true);
      expect(report.scenarios.length).toBeGreaterThan(0);
      if (spec.specRel && spec.citationId) {
        appendVerificationEvidenceResults({
          rootDir: ROOT_DIR,
          outputPath: path.join(ROOT_DIR, EVIDENCE_REL),
          provider: 'vitest-bdd',
          runId: 'chg-091-root-bdd',
          results: [
            {
              'test-id': `BDD-${spec.id}`,
              level: 'integration',
              outcome: 'passed',
              citations: [
                {
                  id: spec.citationId,
                  digest: contentDigestFile(path.join(ROOT_DIR, spec.specRel)),
                },
              ],
            },
          ],
        });
      }
    });
  }
});
