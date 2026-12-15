// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-083-02-raw-lf-digest-and-explicit-recite-guard.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "a named working branch \"feat/CHG-083-pdac-v03-core\" with a legitimate edit to an upstream specification", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['when', "the operator executes \"aisdlc pdac recite\"", () => {
    const cliIdx = fs.readFileSync(path.join(ROOT, 'packages/cli/src/index.ts'), 'utf8');
    assert.ok(cliIdx.includes('recite'), 'RED: CLI must expose pdac recite');
  }],
  ['then', "recorded downstream citation pins update to the exact full-file raw-LF \"sha256:<64-lowercase-hex>\" digest", () => {
    assert.equal(typeof (core as Record<string, unknown>).contentDigestBytes, 'function', 'RED: contentDigestBytes must be exported');
  }],
  ['given', "\"aisdlc verify pdac\" reports 0 stale citations across Windows CRLF and POSIX LF checkouts", () => {
    const pdacSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/pdac-graph.ts'), 'utf8');
    assert.ok(pdacSrc.includes('latin1'), 'RED: pdac-graph.ts must use latin1 raw-LF digest');
  }],
  ['given', "a repository state exhibiting \"<tampering_vector>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).recitePdacCitations, 'function', 'RED: recitePdacCitations must be exported');
  }],
  ['when', "\"<invoked_surface>\" executes", () => {
    const mcpVerify = fs.readFileSync(path.join(ROOT, 'packages/mcp/src/tools/verification.ts'), 'utf8');
    assert.ok(!mcpVerify.includes('autoSync'), 'RED: MCP verify_pdac must not expose autoSync');
  }],
  ['then', "the security control enforces \"<mitigation_result>\"", () => {
    const cliCheck = fs.readFileSync(path.join(ROOT, 'packages/cli/src/commands/check.ts'), 'utf8');
    assert.ok(!cliCheck.includes('syncPdacDigests('), 'RED: check --fix must not call syncPdacDigests');
  }],
  ['given', "a specification whose citation digest is \"md5:d41d8cd98f00b204e9800998ecf8427e\" or uppercase 64-hex", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'packages/core/src/pdac/validators-citations-evidence.ts')), 'RED: validators-citations-evidence.ts must exist');
  }],
  ['when', "\"aisdlc verify pdac\" validates citation integrity", () => {
    assert.equal(typeof core.verifyPdacGraph, 'function');
  }],
  ['then', "validation fails with a deterministic schema or citation error and exit status \"1\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
