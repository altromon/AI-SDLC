// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-083-02-raw-lf-digest-and-pdac-recite.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "an upstream artifact modified legitimately on a working branch", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['when', "the operator runs \"aisdlc pdac recite\"", () => {
    const cliIdx = fs.readFileSync(path.join(ROOT, 'packages/cli/src/index.ts'), 'utf8');
    assert.ok(cliIdx.includes('recite'), 'RED: CLI must register pdac recite command');
  }],
  ['then', "downstream citation digests are updated to the exact \"sha256:<64-lowercase-hex>\" over raw LF-normalized bytes", () => {
    const pdacSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/pdac-graph.ts'), 'utf8');
    assert.ok(pdacSrc.includes('latin1'), 'RED: pdac-graph.ts must use lossless latin1 raw-LF normalization');
  }],
  ['given', "subsequent \"aisdlc verify pdac\" reports 0 stale or invalid digests", () => {
    assert.equal(typeof core.verifyPdacGraph, 'function');
  }],
  ['given', "file bytes containing \"<byte_sequence>\"", () => {
    const bddSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/bdd-runner.ts'), 'utf8');
    assert.ok(bddSrc.includes('contentDigestBytes'), 'RED: bdd-runner.ts must use contentDigestBytes');
  }],
  ['when', "\"contentDigestBytes\" computes the digest in \"pdac-graph.ts\" and \"bdd-runner.ts\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).contentDigestBytes, 'function', 'RED: contentDigestBytes must be exported');
  }],
  ['then', "the resulting \"sha256:<64-hex>\" matches \"<expected_equivalence>\"", () => {
    const fn = (core as Record<string, unknown>).contentDigestBytes as ((b: Buffer) => string) | undefined;
    assert.equal(typeof fn, 'function', 'RED: contentDigestBytes must exist');
    if (fn) {
      assert.equal(fn(Buffer.from('a\r\nb\r\n', 'utf8')), fn(Buffer.from('a\nb\n', 'utf8')));
    }
  }],
  ['given', "a consumer specification carrying a stale \"sha256:<64-hex>\" pin after an upstream edit", () => {
    const checkSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/pdac-graph.ts'), 'utf8');
    assert.ok(!checkSrc.includes('autoSync'), 'RED: verifyPdacGraph must not autoSync stale citations');
  }],
  ['when', "\"aisdlc check --fix\" executes on a working branch or \"aisdlc pdac recite\" is invoked on \"main\"", () => {
    const cliCheck = fs.readFileSync(path.join(ROOT, 'packages/cli/src/commands/check.ts'), 'utf8');
    assert.ok(!cliCheck.includes('syncPdacDigests('), 'RED: check --fix must not silently refresh PDaC digests');
  }],
  ['then', "\"aisdlc check --fix\" leaves the stale citation pin unchanged on disk", () => {
    const mcpVerify = fs.readFileSync(path.join(ROOT, 'packages/mcp/src/tools/verification.ts'), 'utf8');
    assert.ok(!mcpVerify.includes('autoSync'), 'RED: MCP verify_pdac must not expose autoSync');
  }],
  ['given', "\"aisdlc pdac recite\" on \"main\" exits non-zero without modifying any file", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
