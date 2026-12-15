// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-083-01-closed-schemas-and-qr-parity.feature)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { BddStepRegistry } from '@aisdlc/core';
import * as core from '../../packages/core/src/index.js';

const ROOT = process.cwd();

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string, () => void]> = [
  ['given', "\"schemas/product/common.schema.json\" and the 11 v1alpha2 product artifact schemas are registered in \"schemas.ts\"", () => {
    const commonPath = path.join(ROOT, 'schemas/product/common.schema.json');
    assert.ok(fs.existsSync(commonPath), 'RED: schemas/product/common.schema.json must exist');
    const sbPath = path.join(ROOT, 'schemas/product/structured-behaviour.schema.json');
    const lcPath = path.join(ROOT, 'schemas/product/domain-lifecycle.schema.json');
    assert.ok(fs.existsSync(sbPath), 'RED: structured-behaviour.schema.json must exist');
    assert.ok(fs.existsSync(lcPath), 'RED: domain-lifecycle.schema.json must exist');
  }],
  ['given', "\"schemas/security/security-req.schema.json\" and \"schemas/privacy/privacy-req.schema.json\" require \"quality-attribute\", \"applies-to\", and \"verification\"", () => {
    const secSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/security/security-req.schema.json'), 'utf8'));
    const privSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/privacy/privacy-req.schema.json'), 'utf8'));
    for (const reqKey of ['quality-attribute', 'applies-to', 'verification']) {
      assert.ok((secSchema.required ?? []).includes(reqKey), `RED: security-req.schema.json must require ${reqKey}`);
      assert.ok((privSchema.required ?? []).includes(reqKey), `RED: privacy-req.schema.json must require ${reqKey}`);
    }
  }],
  ['when', "\"verifyArtifactsSchemas\" validates compliant \"ACT\", \"JRN\", \"UC\", \"BR\", \"TERM\", \"BC\", \"FR\", \"QR\", \"CON\", \"SB\", \"LC\", \"SEC-REQ\", and \"PRIV-REQ\" frontmatters", () => {
    assert.equal(typeof (core as Record<string, unknown>).createPdacSchemaRegistry, 'function', 'RED: createPdacSchemaRegistry must be exported');
  }],
  ['then', "all 13 artifact kinds pass Draft 2020-12 schema validation with 0 errors", () => {
    const common = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/product/common.schema.json'), 'utf8'));
    assert.equal(common.$schema, 'https://json-schema.org/draft/2020-12/schema');
  }],
  ['given', "isolated \"SEC-REQ-*\" and \"PRIV-REQ-*\" artifacts produce 0 PDaC model errors", () => {
    assert.equal(typeof (core as Record<string, unknown>).verifyPdacModel, 'function', 'RED: verifyPdacModel must be exported');
  }],
  ['given', "an artifact of kind \"<artifact_kind>\" authored with \"<frontmatter_shape>\"", () => {
    assert.ok(fs.existsSync(path.join(ROOT, 'schemas/product/common.schema.json')), 'RED: common.schema.json required for outline');
  }],
  ['when', "the v1alpha2 schema registry validates the frontmatter", () => {
    assert.equal(typeof (core as Record<string, unknown>).createPdacSchemaRegistry, 'function', 'RED: createPdacSchemaRegistry must be exported');
  }],
  ['then', "the schema verdict is \"<expected_verdict>\"", () => {
    assert.equal(typeof (core as Record<string, unknown>).validateFrontmatterWithRegistry, 'function', 'RED: validateFrontmatterWithRegistry must be exported');
  }],
  ['given', "a \"functional-requirement\" or \"privacy-requirement\" frontmatter containing legacy \"verifiable-by\" or undeclared extra keys", () => {
    const frSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/product/functional-requirement.schema.json'), 'utf8'));
    assert.equal(frSchema.unevaluatedProperties, false, 'RED: closed v1alpha2 schema must set unevaluatedProperties: false');
  }],
  ['when', "\"verifyArtifactsSchemas\" evaluates the document", () => {
    assert.equal(typeof core.verifyArtifactsSchemas, 'function');
  }],
  ['then', "validation fails and reports the offending additional property", () => {
    const schemasSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/schemas.ts'), 'utf8');
    assert.ok(!schemasSrc.includes('JSON.stringify(err.data)'), 'RED: schemas.ts must not interpolate raw err.data scalars');
  }],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text, fn] of STEP_SPECS) {
    registry[method](text, fn);
  }
}
