// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-083-pdac-v03-core.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "closed v1alpha2 product schemas, task-plan schema mapping, and QR-aligned security/privacy schemas are installed and registered in Ajv2020", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'schemas/product/common.schema.json')), 'RED: common.schema.json must exist');
  }],
  ['given', "\"aisdlc migrate\" and \"aisdlc pdac recite\" align the 138 pre-existing root artifacts, 8 \"examples/sentinel-core/\" artifacts, and native \"UC-083\" model to raw-LF SHA-256 pins", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['when', "\"aisdlc verify all\" and \"pnpm run verify:example\" execute on \"feat/CHG-083-pdac-v03-core\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "all 50 non-OpenSpec \"PRODUCT*\" validators and \"AISDLC001\" through \"AISDLC004\" plus \"AISDLC008\" report 0 blocking errors", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateAisdlcPolicies, 'function', 'RED: validateAisdlcPolicies must be exported');
  }],
  ['given', "all 25 root \"SEC-REQ-*\", 3 root \"PRIV-REQ-*\", and 1 example \"SEC-REQ-*\" pass with 0 PDaC errors and 0 \"*-083-*\" IDs appear in \"pdac-v5-ratchet.json\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'pdac-v5-ratchet.json')), 'RED: pdac-v5-ratchet.json must exist');
  }],
  ['given', "a repository fixture exhibiting \"<boundary_case>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/yaml-safe.ts')), 'RED: pdac/yaml-safe.ts must exist');
  }],
  ['when', "\"<invoked_surface>\" executes", () => {
    assert.equal(typeof (core as Record<string, unknown>).parseSafeYamlFrontmatter, 'function', 'RED: parseSafeYamlFrontmatter must be exported');
  }],
  ['then', "the deterministic result matches \"<expected_outcome>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).sortDiagnosticsDeterministically, 'function', 'RED: sortDiagnosticsDeterministically must be exported');
  }],
  ['given', "an unratcheted fixture with mixed EN/ES headings, a non-terminal LC state lacking a path to a terminal, or missing scenario-ref", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-aisdlc.ts')), 'RED: validators-aisdlc.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac --json\" runs", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "diagnostics are emitted in Unicode code-point order with RFC 6901 JSON Pointers and status code \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).formatRfc6901Pointer, 'function', 'RED: formatRfc6901Pointer must be exported');
  }],
  ['given', "untrusted YAML with structural anchors or duplicate keys, a mutating recite on \"main\" or detached HEAD, an expanded ratchet JSON, or an ancestor symlink or \".git/\" target", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/yaml-safe.ts')), 'RED: pdac/yaml-safe.ts must exist');
  }],
  ['when', "the corresponding PDaC validator, CLI command, or MCP tool executes", () => {
    assert.equal(typeof (core as Record<string, unknown>).evaluatePdacV5Ratchet, 'function', 'RED: evaluatePdacV5Ratchet must be exported');
  }],
  ['then', "execution fails closed before alias expansion or write with \"PRODUCT001\" or exit status \"1\" and modifies zero unauthorized files", () => {
    const jailSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/migrate/fs-jail.ts'), 'utf8');
    assert.ok(jailSrc.includes('.git'), 'RED: fs-jail.ts must enforce explicit .git/ denylist');
  }],
  ['given', "a repository under \"/home/operator/repo\" containing author identifier \"dev@example.com\" in invalid frontmatter scalars or revision history", () => {
    const schemasSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/schemas.ts'), 'utf8');
    assert.ok(!schemasSrc.includes('JSON.stringify(err.data)'), 'RED: schemas.ts must not echo err.data');
  }],
  ['when', "\"aisdlc verify pdac --json\", \"aisdlc verify schemas\", \"aisdlc pdac recite --dry-run --json\", and \"aisdlc migrate\" execute", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['then', "outputs and \".backup/\" manifests contain only repoRoot-relative POSIX paths and RFC 6901 pointers without \"/home/operator\" or \"dev@example.com\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/diagnostics.ts')), 'RED: pdac/diagnostics.ts must exist');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
