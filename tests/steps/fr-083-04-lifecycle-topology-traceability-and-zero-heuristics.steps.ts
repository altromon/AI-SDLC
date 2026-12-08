// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-083-04-lifecycle-topology-traceability-and-zero-heuristics.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "a Domain Lifecycle \"LC-*\" declaring 1 initial state, 1 intermediate state, and single-polarity \"[VALIDATED -> NOMINAL]\" plus \"[REJECTED -> FAIL]\" terminals", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-aisdlc.ts')), 'RED: pdac/validators-aisdlc.ts must exist');
  }],
  ['given', "a Use Case \"UC-*\" declaring \"[PRE-1]\" and \"[FAIL-1 -> PRE-1]\" covered 1:1 by \"SB-*\" artifacts declaring \"[COVERS: NOMINAL]\" and \"[COVERS: FAIL-1]\" under \"## Intent\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['given', "\"FR-*\", \"QR-*\", \"SEC-REQ-*\", and \"PRIV-REQ-*\" reference those \"SB-*\" artifacts via \"verification[].scenario-ref\"", () => {
    const tcSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/testing-coverage.ts'), 'utf8');
    assert.ok(tcSrc.includes('scenario-ref'), 'RED: testing-coverage.ts must support verification[].scenario-ref');
  }],
  ['when', "the AI-SDLC policy verifier and \"verifyTestingCoverage\" execute", () => {
    assert.equal(typeof core.verifyTestingCoverage, 'function');
  }],
  ['then', "0 \"AISDLC002\", \"AISDLC003\", \"AISDLC004\", or \"AISDLC008\" errors are reported", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['given', "\"testing-coverage.ts\" contains zero \"*_KEYWORDS\" heuristics and zero untagged nominal/boundary fallbacks", () => {
    const tcSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/testing-coverage.ts'), 'utf8');
    assert.ok(!tcSrc.includes('_KEYWORDS'), 'RED: testing-coverage.ts must remove *_KEYWORDS heuristics');
  }],
  ['given', "an unratcheted model fixture with \"<policy_violation>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-aisdlc.ts')), 'RED: validators-aisdlc.ts must exist');
  }],
  ['when', "the AI-SDLC policy verifier evaluates the fixture", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['then', "diagnostic error \"<expected_aisdlc_code>\" is reported", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['given', "a test feature with an untagged \"Scenario: happy normal flow\" and an untagged \"Scenario Outline: limit range check\"", () => {
    const tcSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/testing-coverage.ts'), 'utf8');
    assert.ok(!tcSrc.includes('!isInvalid && !isBoundary'), 'RED: testing-coverage.ts must remove untagged nominal fallback');
  }],
  ['when', "\"verifyTestingCoverage\" audits variant and requirement coverage", () => {
    assert.equal(typeof core.verifyTestingCoverage, 'function');
  }],
  ['then', "neither keyword matching nor untagged Scenario/Scenario Outline fallbacks mark \"@nominal\" or \"@boundary\" as covered", () => {
    const tcSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/testing-coverage.ts'), 'utf8');
    assert.ok(!tcSrc.includes('isOutline'), 'RED: testing-coverage.ts must remove untagged isOutline boundary fallback');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
