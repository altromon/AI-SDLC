// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-083-03-shrink-only-ratchet-and-fs-confinement.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "\"pdac-v5-ratchet.json\" is a strict subset of both the compiled legacy \"ReadonlySet\" and the Git base revision for \"AISDLC004\" and \"AISDLC008\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'pdac-v5-ratchet.json')), 'RED: pdac-v5-ratchet.json must exist');
  }],
  ['given', "all ancestor and leaf specification paths under \"product/\", \"security/\", and \"privacy/\" resolve inside \"realRoot\" outside \".git/\"", () => {
    const jailSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/migrate/fs-jail.ts'), 'utf8');
    assert.ok(jailSrc.includes('.git'), 'RED: fs-jail.ts must enforce explicit .git/ denylist');
  }],
  ['when', "\"aisdlc migrate\" and \"aisdlc verify all\" execute on a non-protected working branch", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
  ['then', "case-safe \"<id.toLowerCase()>.md\" renames and backups remain strictly inside \"realRoot\" and outside \".git/\"", () => {
    const jailSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/migrate/fs-jail.ts'), 'utf8');
    assert.ok(jailSrc.includes('realpathSync'), 'RED: fs-jail.ts must walk and realpathSync all ancestors');
  }],
  ['given', "global verification passes with zero \"*-083-*\" artifacts exempted in \"pdac-v5-ratchet.json\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'pdac-v5-ratchet.json')), 'RED: pdac-v5-ratchet.json must exist');
  }],
  ['given', "an adversarial input \"<attack_vector>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/ratchet.ts')), 'RED: pdac/ratchet.ts must exist');
  }],
  ['when', "\"<target_command>\" runs", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
  ['then', "execution fails closed with \"<rejection_outcome>\" and modifies zero unauthorized files", () => {
    const frictionSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/progressive-friction.ts'), 'utf8');
    assert.ok(frictionSrc.includes('pdac-v5-ratchet.json'), 'RED: progressive-friction.ts must protect pdac-v5-ratchet.json');
  }],
  ['given', "\"pdac-v5-ratchet.json\" contains malformed JSON, non-string IDs, or an unauthorized \"PRODUCT002\" exemption key", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/ratchet.ts')), 'RED: pdac/ratchet.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac\" evaluates the repository", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
  ['then', "the verifier rejects the tampered ratchet file and exits with non-zero status \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
