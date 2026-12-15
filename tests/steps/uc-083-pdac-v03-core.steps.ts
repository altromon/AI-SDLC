// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/uc-083-pdac-v03-core.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "\"schemas/product/\" installs the closed PDaC v1alpha2 schemas and \"security-req.schema.json\" plus \"privacy-req.schema.json\" follow the QR contract", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'schemas/product/common.schema.json')), 'RED: common.schema.json must exist');
  }],
  ['given', "\"aisdlc migrate\" and \"aisdlc pdac recite\" align repository artifacts to raw-LF SHA-256 digests and homogeneous bilingual headings", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['given', "\"UC-083-PDAC-V03-CORE\" is modeled natively with \"TERM-083-*\", \"LC-083-*\", and \"SB-083-*\" outside \"pdac-v5-ratchet.json\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'pdac-v5-ratchet.json')), 'RED: pdac-v5-ratchet.json must exist');
  }],
  ['when', "\"aisdlc verify all\" executes on \"feat/v5-pdac-deterministic-validation\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "all 50 non-OpenSpec \"PRODUCT*\" validators and \"AISDLC001\" through \"AISDLC004\" plus \"AISDLC008\" report 0 blocking errors", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['given', "all 25 root \"SEC-REQ-*\" and 3 root \"PRIV-REQ-*\" artifacts pass verification with 0 PDaC errors", () => {
    const secSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/security/security-req.schema.json'), 'utf8'));
    assert.ok((secSchema.required ?? []).includes('quality-attribute'), 'RED: security-req.schema.json must require quality-attribute');
  }],
  ['given', "a workspace state with \"<boundary_condition>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/diagnostics.ts')), 'RED: pdac/diagnostics.ts must exist');
  }],
  ['when', "\"<command>\" runs against the repository", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "the verifier produces \"<expected_outcome>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).sortDiagnosticsDeterministically, 'function', 'RED: sortDiagnosticsDeterministically must be exported');
  }],
  ['given', "an unratcheted product model containing mixed EN/ES headings, a deadlocked LC state, or a missing \"[FAIL-j -> PRE-k | BR-*]\" mapping", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-aisdlc.ts')), 'RED: pdac/validators-aisdlc.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac --json\" executes", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "deterministic diagnostics are emitted in Unicode code-point order with RFC 6901 JSON Pointers where applicable", () => {
    assert.equal(typeof (core as Record<string, unknown>).formatRfc6901Pointer, 'function', 'RED: formatRfc6901Pointer must be exported');
  }],
  ['given', "the command exits with non-zero status \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
