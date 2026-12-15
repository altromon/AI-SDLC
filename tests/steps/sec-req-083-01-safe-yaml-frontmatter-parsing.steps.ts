// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-083-01-safe-yaml-frontmatter-parsing.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "a Markdown artifact within 256 KiB whose frontmatter includes \"'R&D *v1* !ok'\", a \"|\" block scalar, and a \"#\" comment", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/yaml-safe.ts')), 'RED: pdac/yaml-safe.ts must exist');
  }],
  ['when', "the shared hardened parser runs across \"schemas.ts\", \"pdac-graph.ts\", \"traceability.ts\", \"duplicates.ts\", \"testing-coverage.ts\", and \"progressive-friction.ts\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).parseSafeYamlFrontmatter, 'function', 'RED: parseSafeYamlFrontmatter must be exported');
  }],
  ['then', "pre-lexing and \"yaml.JSON_SCHEMA\" parsing succeed with 0 \"PRODUCT001\" or \"PRODUCT002\" diagnostics", () => {
    assert.equal(typeof (core as Record<string, unknown>).scanSafeYamlPreLexer, 'function', 'RED: scanSafeYamlPreLexer must be exported');
  }],
  ['given', "every verifier observes the identical prototype-safe frontmatter object", () => {
    assert.equal(typeof (core as Record<string, unknown>).parseSafeYamlFrontmatter, 'function', 'RED: parseSafeYamlFrontmatter must be exported');
  }],
  ['given', "an untrusted specification or sidecar containing \"<hostile_yaml_construct>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/yaml-safe.ts')), 'RED: pdac/yaml-safe.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac\" evaluates the workspace", () => {
    assert.equal(typeof (core as Record<string, unknown>).scanSafeYamlPreLexer, 'function', 'RED: scanSafeYamlPreLexer must be exported');
  }],
  ['then', "the pre-lexer or parser rejects the document before alias expansion with error code \"<expected_code>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).parseSafeYamlFrontmatter, 'function', 'RED: parseSafeYamlFrontmatter must be exported');
  }],
  ['given', "a Markdown file with truncated YAML frontmatter or a frontmatter block exceeding 256 KiB", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/yaml-safe.ts')), 'RED: pdac/yaml-safe.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac --json\" executes", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['then', "deterministic diagnostic \"PRODUCT001\" is emitted for the offending POSIX-relative file path", () => {
    assert.equal(typeof (core as Record<string, unknown>).parseSafeYamlFrontmatter, 'function', 'RED: parseSafeYamlFrontmatter must be exported');
  }],
  ['given', "the CLI exits with status code \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
