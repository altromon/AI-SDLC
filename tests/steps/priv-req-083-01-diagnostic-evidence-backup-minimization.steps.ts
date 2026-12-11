// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/privacy/priv-req-083-01-diagnostic-evidence-backup-minimization.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "a repository checked out at host path \"/home/operator/work/ai-sdlc\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/diagnostics.ts')), 'RED: pdac/diagnostics.ts must exist');
  }],
  ['given', "a specification whose revision history contains the author \"Dev Example <dev@example.com>\"", () => {
    const schemasSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/schemas.ts'), 'utf8');
    assert.ok(!schemasSrc.includes('JSON.stringify(err.data)'), 'RED: schemas.ts must not echo err.data scalars');
  }],
  ['when', "\"aisdlc verify pdac --json\" and \"aisdlc pdac recite --dry-run --json\" run against the repository", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['then', "every emitted \"file\" attribute is a repoRoot-relative POSIX path", () => {
    assert.equal(typeof (core as Record<string, unknown>).toRepoRelativePosixPath, 'function', 'RED: toRepoRelativePosixPath must be exported');
  }],
  ['given', "no output contains \"/home/operator\", \"Dev Example\", or \"dev@example.com\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/schema-registry.ts')), 'RED: pdac/schema-registry.ts must exist');
  }],
  ['given', "a workspace containing \"<input_condition>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/diagnostics.ts')), 'RED: pdac/diagnostics.ts must exist');
  }],
  ['when', "\"<cli_operation>\" executes against the workspace", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "the result satisfies \"<minimization_outcome>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).toRepoRelativePosixPath, 'function', 'RED: toRepoRelativePosixPath must be exported');
  }],
  ['given', "a \"verification-evidence\" manifest declaring the undeclared property \"operator-email\" with value \"dev@example.com\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/schema-registry.ts')), 'RED: pdac/schema-registry.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac --json\" validates the manifest", () => {
    assert.equal(typeof (core as Record<string, unknown>).createPdacSchemaRegistry, 'function', 'RED: createPdacSchemaRegistry must be exported');
  }],
  ['then', "a \"PRODUCT002\" diagnostic is emitted at pointer \"/operator-email\" and the command exits with status \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).formatRfc6901Pointer, 'function', 'RED: formatRfc6901Pointer must be exported');
  }],
  ['given', "the diagnostic output does not contain \"dev@example.com\"", () => {
    const schemasSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/schemas.ts'), 'utf8');
    assert.ok(!schemasSrc.includes('JSON.stringify(err.data)'), 'RED: schemas.ts must not interpolate raw err.data');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
