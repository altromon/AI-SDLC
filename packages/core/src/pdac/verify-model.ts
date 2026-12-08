/**
 * AI-SDLC: Unified PDaC v0.3 Model Validator (50 non-OpenSpec PRODUCT* codes)
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-04
 */

import { dedupeDiagnostics, type PdacDiagnostic } from './diagnostics.js';
import { createPdacSchemaRegistry } from './schema-registry.js';
import { validateBaselineArtifacts } from './validators-baseline.js';
import { validateChangesAndConfig } from './validators-changes-config.js';
import { validateCitationsAndEvidence } from './validators-citations-evidence.js';

export interface VerifyPdacModelResult {
  success: boolean;
  diagnostics: PdacDiagnostic[];
}

/**
 * Validates the complete PDaC product model (baseline, changes/config, citations/evidence).
 */
export function verifyPdacModel(options: { rootDir?: string } = {}): VerifyPdacModelResult {
  const rootDir = options.rootDir || process.cwd();
  const registry = createPdacSchemaRegistry(rootDir);
  const baseline = validateBaselineArtifacts(rootDir, registry);
  const changeDiags = validateChangesAndConfig(rootDir, registry, baseline.artifacts);
  const citationDiags = validateCitationsAndEvidence(rootDir, registry, baseline.artifacts);
  const diagnostics = dedupeDiagnostics([...baseline.diagnostics, ...changeDiags, ...citationDiags]);
  return {
    success: !diagnostics.some((d) => d.severity === 'error'),
    diagnostics,
  };
}

export const validatePdacModel = verifyPdacModel;
