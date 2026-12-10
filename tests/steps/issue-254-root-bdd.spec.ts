// Traceability: FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001 FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001 FR-056-SCA-SBOM-INGESTION-001 FR-063-UI-E2E-MODALITY-GATE-001 FR-064-REASONING-EFFORT-TRAILER-001 FR-065-CODE-GRAPH-REPO-MAP-001 FR-065-TASK-CONTEXT-PACKER-001 FR-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY-001 FR-066-MULTILANG-GRAPH-RESOLUTION-001 FR-068-LANGUAGE-AGNOSTIC-TEST-STACK-001 FR-069-LANGUAGE-AGNOSTIC-CODING-RULES-001 FR-071-GHERKIN-SCAFFOLD-POLYGLOT-FIX-001 FR-072-POLYGLOT-REGISTRY-BDD-JVM-CPP-001 FR-075-POLYGLOT-CODING-RULES-ANTIBYPASS-001
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { BddStepRegistry, executeBddFeature } from '../../packages/core/src/index.js';
import { registerSteps as registerSb054Fail1 } from './sb-054-fail-1-unknown-ecosystem-or-missing-license.steps.js';
import { registerSteps as registerSb054Nom } from './sb-054-nominal-maven-purl-attribution.steps.js';
import { registerSteps as registerSb055Fail1 } from './sb-055-fail-1-missing-cli-or-cache.steps.js';
import { registerSteps as registerSb055Fail2 } from './sb-055-fail-2-blocked-repo-config.steps.js';
import { registerSteps as registerSb055Nom } from './sb-055-nominal-offline-resolution.steps.js';
import { registerSteps as registerSb056Fail1 } from './sb-056-fail-1-invalid-or-empty-sbom.steps.js';
import { registerSteps as registerSb056Fail2 } from './sb-056-fail-2-path-outside-root.steps.js';
import { registerSteps as registerSb056Nom } from './sb-056-nominal-sbom-gap-fill.steps.js';
import { registerSteps as registerSb063Fail1 } from './sb-063-fail-1-stub-or-missing-driver.steps.js';
import { registerSteps as registerSb063Nom } from './sb-063-nominal-modality-driver-match.steps.js';
import { registerSteps as registerSb064Fail1 } from './sb-064-fail-1-invalid-or-missing-effort.steps.js';
import { registerSteps as registerSb064Nom } from './sb-064-nominal-effort-trailer-telemetry.steps.js';
import { registerSteps as registerSb065Fail1 } from './sb-065-fail-1-missing-task-or-unindexed.steps.js';
import { registerSteps as registerSb065Nom } from './sb-065-nominal-graph-and-context-pack.steps.js';
import { registerSteps as registerSb066Fail1Links } from './sb-066-fail-1-broken-links-or-numbering.steps.js';
import { registerSteps as registerSb066Fail1Ref } from './sb-066-fail-1-unresolvable-external-ref.steps.js';
import { registerSteps as registerSb066NomBudget } from './sb-066-nominal-context-budget-consistency.steps.js';
import { registerSteps as registerSb066NomMulti } from './sb-066-nominal-multilang-edge-resolution.steps.js';
import { registerSteps as registerSb068Fail1 } from './sb-068-fail-1-unconfigured-or-stub-e2e.steps.js';
import { registerSteps as registerSb068Nom } from './sb-068-nominal-nested-stack-and-web-driver.steps.js';
import { registerSteps as registerSb069Fail1 } from './sb-069-fail-1-missing-coding-rules.steps.js';
import { registerSteps as registerSb069Nom } from './sb-069-nominal-nested-rules-deploy-verify.steps.js';
import { registerSteps as registerSb071Fail1 } from './sb-071-fail-1-invalid-feature-input.steps.js';
import { registerSteps as registerSb071Nom } from './sb-071-nominal-unique-polyglot-steps.steps.js';
import { registerSteps as registerSb072Fail1 } from './sb-072-fail-1-unknown-lang-or-excluded-dir.steps.js';
import { registerSteps as registerSb072Nom } from './sb-072-nominal-registry-jvm-cpp.steps.js';
import { registerSteps as registerSb075Fail1 } from './sb-075-fail-1-bypass-or-protected-patch.steps.js';
import { registerSteps as registerSb075Nom } from './sb-075-nominal-antibypass-compliant.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');

const ISSUE_254_BDD_SPECS: readonly BddSuiteSpec[] = [
  { id: 'SB-054-NOMINAL', featureRel: 'tests/features/sb-054-nominal-maven-purl-attribution.feature', register: registerSb054Nom },
  { id: 'SB-054-FAIL-1', featureRel: 'tests/features/sb-054-fail-1-unknown-ecosystem-or-missing-license.feature', register: registerSb054Fail1 },
  { id: 'SB-055-NOMINAL', featureRel: 'tests/features/sb-055-nominal-offline-resolution.feature', register: registerSb055Nom },
  { id: 'SB-055-FAIL-1', featureRel: 'tests/features/sb-055-fail-1-missing-cli-or-cache.feature', register: registerSb055Fail1 },
  { id: 'SB-055-FAIL-2', featureRel: 'tests/features/sb-055-fail-2-blocked-repo-config.feature', register: registerSb055Fail2 },
  { id: 'SB-056-NOMINAL', featureRel: 'tests/features/sb-056-nominal-sbom-gap-fill.feature', register: registerSb056Nom },
  { id: 'SB-056-FAIL-1', featureRel: 'tests/features/sb-056-fail-1-invalid-or-empty-sbom.feature', register: registerSb056Fail1 },
  { id: 'SB-056-FAIL-2', featureRel: 'tests/features/sb-056-fail-2-path-outside-root.feature', register: registerSb056Fail2 },
  { id: 'SB-063-NOMINAL', featureRel: 'tests/features/sb-063-nominal-modality-driver-match.feature', register: registerSb063Nom },
  { id: 'SB-063-FAIL-1', featureRel: 'tests/features/sb-063-fail-1-stub-or-missing-driver.feature', register: registerSb063Fail1 },
  { id: 'SB-064-NOMINAL', featureRel: 'tests/features/sb-064-nominal-effort-trailer-telemetry.feature', register: registerSb064Nom },
  { id: 'SB-064-FAIL-1', featureRel: 'tests/features/sb-064-fail-1-invalid-or-missing-effort.feature', register: registerSb064Fail1 },
  { id: 'SB-065-NOMINAL', featureRel: 'tests/features/sb-065-nominal-graph-and-context-pack.feature', register: registerSb065Nom },
  { id: 'SB-065-FAIL-1', featureRel: 'tests/features/sb-065-fail-1-missing-task-or-unindexed.feature', register: registerSb065Fail1 },
  { id: 'SB-066-NOMINAL-BUDGET', featureRel: 'tests/features/sb-066-nominal-context-budget-consistency.feature', register: registerSb066NomBudget },
  { id: 'SB-066-FAIL-1-LINKS', featureRel: 'tests/features/sb-066-fail-1-broken-links-or-numbering.feature', register: registerSb066Fail1Links },
  { id: 'SB-066-NOMINAL-MULTI', featureRel: 'tests/features/sb-066-nominal-multilang-edge-resolution.feature', register: registerSb066NomMulti },
  { id: 'SB-066-FAIL-1-REF', featureRel: 'tests/features/sb-066-fail-1-unresolvable-external-ref.feature', register: registerSb066Fail1Ref },
  { id: 'SB-068-NOMINAL', featureRel: 'tests/features/sb-068-nominal-nested-stack-and-web-driver.feature', register: registerSb068Nom },
  { id: 'SB-068-FAIL-1', featureRel: 'tests/features/sb-068-fail-1-unconfigured-or-stub-e2e.feature', register: registerSb068Fail1 },
  { id: 'SB-069-NOMINAL', featureRel: 'tests/features/sb-069-nominal-nested-rules-deploy-verify.feature', register: registerSb069Nom },
  { id: 'SB-069-FAIL-1', featureRel: 'tests/features/sb-069-fail-1-missing-coding-rules.feature', register: registerSb069Fail1 },
  { id: 'SB-071-NOMINAL', featureRel: 'tests/features/sb-071-nominal-unique-polyglot-steps.feature', register: registerSb071Nom },
  { id: 'SB-071-FAIL-1', featureRel: 'tests/features/sb-071-fail-1-invalid-feature-input.feature', register: registerSb071Fail1 },
  { id: 'SB-072-NOMINAL', featureRel: 'tests/features/sb-072-nominal-registry-jvm-cpp.feature', register: registerSb072Nom },
  { id: 'SB-072-FAIL-1', featureRel: 'tests/features/sb-072-fail-1-unknown-lang-or-excluded-dir.feature', register: registerSb072Fail1 },
  { id: 'SB-075-NOMINAL', featureRel: 'tests/features/sb-075-nominal-antibypass-compliant.feature', register: registerSb075Nom },
  { id: 'SB-075-FAIL-1', featureRel: 'tests/features/sb-075-fail-1-bypass-or-protected-patch.feature', register: registerSb075Fail1 },
];

describe('Issue #254 Consolidated 13 UCs Root Executable BDD Suite', () => {
  for (const spec of ISSUE_254_BDD_SPECS) {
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
