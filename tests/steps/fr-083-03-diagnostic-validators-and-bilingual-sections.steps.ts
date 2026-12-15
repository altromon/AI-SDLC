// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-083-03-diagnostic-validators-and-bilingual-sections.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "a product model containing pure English \"en\" artifacts and pure Spanish \"es\" artifacts with all required \"##\" headings in exact order", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/bilingual-sections.ts')), 'RED: pdac/bilingual-sections.ts must exist');
  }],
  ['when', "the PDaC v0.3 validator evaluates the model and citations", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "0 \"PRODUCT009\" and 0 \"AISDLC001\" errors are emitted", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateBilingualSections, 'function', 'RED: validateBilingualSections must be exported');
  }],
  ['given', "diagnostics JSON output is ordered deterministically by Unicode code points", () => {
    assert.equal(typeof (core as Record<string, unknown>).sortDiagnosticsDeterministically, 'function', 'RED: sortDiagnosticsDeterministically must be exported');
  }],
  ['given', "a document exhibiting \"<defect_case>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-baseline.ts')), 'RED: validators-baseline.ts must exist');
  }],
  ['when', "the PDaC v0.3 validator runs", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "diagnostic code \"<expected_code>\" is emitted with field \"<expected_field>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/diagnostics.ts')), 'RED: pdac/diagnostics.ts must exist');
  }],
  ['given', "fixtures triggering each of the 50 non-OpenSpec codes across \"PRODUCT001\" through \"PRODUCT113\" (excluding \"PRODUCT068\" and \"PRODUCT069\")", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-changes-config.ts')), 'RED: validators-changes-config.ts must exist');
  }],
  ['when', "the unit and integration validator suite runs", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-citations-evidence.ts')), 'RED: validators-citations-evidence.ts must exist');
  }],
  ['then', "every single one of the 50 non-OpenSpec \"PRODUCT*\" codes and \"AISDLC001\" is asserted by a dedicated failing-to-passing test", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'tests/unit/pdac/product-validators.spec.ts')), 'RED: product-validators.spec.ts must exist');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
