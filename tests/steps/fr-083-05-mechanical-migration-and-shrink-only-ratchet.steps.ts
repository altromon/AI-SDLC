// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-083-05-mechanical-migration-and-shrink-only-ratchet.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "the root repository contains 138 pre-existing v4 product, security, and privacy artifacts plus CHG-083 specs and \"examples/sentinel-core/\" contains 8 legacy artifacts", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/ratchet.ts')), 'RED: pdac/ratchet.ts must exist');
  }],
  ['when', "\"aisdlc migrate\" and \"aisdlc pdac recite\" execute on root and \"-r examples/sentinel-core\" followed by \"aisdlc verify all\" and \"pnpm run verify:example\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['then', "all 138 migrated root artifacts, 8 migrated example artifacts, and \"UC-083\" pass all 50 non-OpenSpec \"PRODUCT*\" validators and \"AISDLC001\" through \"AISDLC003\" with 0 errors", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['given', "all 25 root \"SEC-REQ-*\", 3 root \"PRIV-REQ-*\", and 1 example \"SEC-REQ-*\" report 0 PDaC errors", () => {
    const secSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/security/security-req.schema.json'), 'utf8'));
    assert.ok((secSchema.required ?? []).includes('quality-attribute'), 'RED: security-req.schema.json must align with QR');
  }],
  ['given', "\"UC-083\", \"TERM-083-*\", \"LC-083-*\", \"SB-083-*\", \"BR-083-*\", \"FR-083-*\", \"SEC-REQ-083-*\", and \"PRIV-REQ-083-01\" pass \"AISDLC004\" and \"AISDLC008\" with 0 entries in \"pdac-v5-ratchet.json\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'pdac-v5-ratchet.json')), 'RED: pdac-v5-ratchet.json must exist');
  }],
  ['given', "root \"pdac-v5-ratchet.json\" initially records 48 legacy \"UC-*\" IDs and 79 legacy requirement IDs", () => {
    const ratchet = JSON.parse(fs.readFileSync(path.join(ROOT, 'pdac-v5-ratchet.json'), 'utf8'));
    assert.equal(ratchet.frozenBaselineCounts?.AISDLC004, 48);
    assert.equal(ratchet.frozenBaselineCounts?.AISDLC008, 79);
  }],
  ['when', "\"<ratchet_mutation>\" occurs in a subsequent commit", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
  ['then', "\"aisdlc verify pdac\" returns \"<gate_outcome>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
  ['given', "a newly authored \"UC-*\" or \"FR-*\" artifact not present in the frozen legacy ratchet snapshot", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/ratchet.ts')), 'RED: pdac/ratchet.ts must exist');
  }],
  ['given', "the artifact omits \"[FAIL-j -> PRE-k | BR-*]\" or uses inline prose instead of \"verification[].scenario-ref\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['when', "\"aisdlc verify all\" runs", () => {
    assert.equal(typeof core.verifyPdacGraph, 'function');
  }],
  ['then', "verification fails immediately with \"AISDLC004\" or \"AISDLC008\" and exit code \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
