/**
 * Cites: FR-097-CODE-GRAPH-SEARCH-EFFECTIVENESS-001, SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS, SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS
 */
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
} from '../../packages/core/src/index.js';
import { registerSteps as registerSb097Nominal } from './sb-097-nominal-code-graph-search-effectiveness.steps.js';
import { registerSteps as registerSb097Fail1 } from './sb-097-fail-1-unmatched-target-and-root-diagnostics.steps.js';
import { registerSteps as registerSpec097 } from './spec-chg-097-code-graph-search-effectiveness.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_097_BDD_SPECS: readonly BddSuiteSpec[] = [
  {
    id: 'SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS',
    featureRel: 'tests/features/sb-097-nominal-code-graph-search-effectiveness.feature',
    specRel: 'specs/product/sb-097-nominal-code-graph-search-effectiveness.md',
    citationId: 'SB-097-NOMINAL-CODE-GRAPH-SEARCH-EFFECTIVENESS',
    register: registerSb097Nominal,
  },
  {
    id: 'SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS',
    featureRel: 'tests/features/sb-097-fail-1-unmatched-target-and-root-diagnostics.feature',
    specRel: 'specs/product/sb-097-fail-1-unmatched-target-and-root-diagnostics.md',
    citationId: 'SB-097-FAIL-1-UNMATCHED-TARGET-AND-ROOT-DIAGNOSTICS',
    register: registerSb097Fail1,
  },
  {
    id: 'SPEC-CHG-097-CODE-GRAPH-SEARCH-EFFECTIVENESS',
    featureRel: 'tests/features/spec-chg-097-code-graph-search-effectiveness.feature',
    register: registerSpec097,
  },
];

describe('CHG-097 Root Executable BDD Suite', () => {
  for (const spec of CHG_097_BDD_SPECS) {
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
          runId: 'chg-097-root-bdd',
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
