import * as path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  appendVerificationEvidenceResults,
  BddStepRegistry,
  contentDigestFile,
  executeBddFeature,
  resetVerificationEvidence,
} from '../../packages/core/src/index.js';
import { registerSteps as registerLc085 } from './lc-085-pdac-v5-migration-lifecycle.steps.js';
import { registerSteps as registerPriv08501 } from './priv-req-085-01-sdd-graph-migrate-guard-data-minimization.steps.js';
import { registerSteps as registerSb085Fail1 } from './sb-085-fail-1-sdd-promotion-and-gherkin-guard.steps.js';
import { registerSteps as registerSb085Fail2 } from './sb-085-fail-2-graph-traceability-and-export-gaps.steps.js';
import { registerSteps as registerSb085Fail3 } from './sb-085-fail-3-migrate-v5-backup-and-rename-failure.steps.js';
import { registerSteps as registerSb085Fail4 } from './sb-085-fail-4-agent-skill-drift-and-guard-failure.steps.js';
import { registerSteps as registerSb085Nominal } from './sb-085-nominal-sdd-graph-migrate-sync.steps.js';
import { registerSteps as registerSec08501 } from './sec-req-085-01-safe-v5-migration-confinement-and-atomic-rename.steps.js';
import { registerSteps as registerSec08502 } from './sec-req-085-02-sdd-mcp-graph-input-hardening-and-guard-integrity.steps.js';
import { registerSteps as registerSpec085 } from './spec-chg-085-sdd-graph-mcp-migrate-agents.steps.js';

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel?: string;
  citationId?: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, '../..');
const EVIDENCE_REL = 'reports/verification-evidence.json';

const CHG_085_BDD_SPECS: readonly BddSuiteSpec[] = [
  { id: 'LC-085-PDAC-V5-MIGRATION-LIFECYCLE', featureRel: 'tests/features/lc-085-pdac-v5-migration-lifecycle.feature', specRel: 'specs/product/lc-085-pdac-v5-migration-lifecycle.md', citationId: 'LC-085-PDAC-V5-MIGRATION-LIFECYCLE', register: registerLc085 },
  { id: 'SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC', featureRel: 'tests/features/sb-085-nominal-sdd-graph-migrate-sync.feature', specRel: 'specs/product/sb-085-nominal-sdd-graph-migrate-sync.md', citationId: 'SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC', register: registerSb085Nominal },
  { id: 'SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD', featureRel: 'tests/features/sb-085-fail-1-sdd-promotion-and-gherkin-guard.feature', specRel: 'specs/product/sb-085-fail-1-sdd-promotion-and-gherkin-guard.md', citationId: 'SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD', register: registerSb085Fail1 },
  { id: 'SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS', featureRel: 'tests/features/sb-085-fail-2-graph-traceability-and-export-gaps.feature', specRel: 'specs/product/sb-085-fail-2-graph-traceability-and-export-gaps.md', citationId: 'SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS', register: registerSb085Fail2 },
  { id: 'SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE', featureRel: 'tests/features/sb-085-fail-3-migrate-v5-backup-and-rename-failure.feature', specRel: 'specs/product/sb-085-fail-3-migrate-v5-backup-and-rename-failure.md', citationId: 'SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE', register: registerSb085Fail3 },
  { id: 'SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE', featureRel: 'tests/features/sb-085-fail-4-agent-skill-drift-and-guard-failure.feature', specRel: 'specs/product/sb-085-fail-4-agent-skill-drift-and-guard-failure.md', citationId: 'SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE', register: registerSb085Fail4 },
  { id: 'SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME', featureRel: 'tests/features/security/sec-req-085-01-safe-v5-migration-confinement-and-atomic-rename.feature', register: (r) => { registerSec08501(r); registerSb085Nominal(r); registerSb085Fail3(r); } },
  { id: 'SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY', featureRel: 'tests/features/security/sec-req-085-02-sdd-mcp-graph-input-hardening-and-guard-integrity.feature', register: (r) => { registerSec08502(r); registerSb085Nominal(r); registerSb085Fail1(r); registerSb085Fail2(r); registerSb085Fail4(r); } },
  { id: 'PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION', featureRel: 'tests/features/privacy/priv-req-085-01-sdd-graph-migrate-guard-data-minimization.feature', register: (r) => { registerPriv08501(r); registerSb085Nominal(r); registerSb085Fail1(r); registerSb085Fail2(r); registerSb085Fail3(r); registerSb085Fail4(r); } },
  { id: 'SPEC-CHG-085-SDD-GRAPH-MCP-MIGRATE-AGENTS', featureRel: 'tests/features/spec-chg-085-sdd-graph-mcp-migrate-agents.feature', register: registerSpec085 },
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
      runId: 'chg-085-root-bdd',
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

describe('CHG-085 Root Executable BDD Suite', () => {
  for (const spec of CHG_085_BDD_SPECS) {
    it(`executes ${spec.id} and emits fresh verification evidence`, async () => {
      await executeAndRecordSpec(spec);
    });
  }
});
