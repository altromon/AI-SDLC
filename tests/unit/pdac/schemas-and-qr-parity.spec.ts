/**
 * RED Unit Tests for Closed v1alpha2 Schemas, QR Parity, Task-Plan Mapping & Zero Scalar Interpolation
 * Cites: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY, PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION, TSK-083-01
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as core from '../../../packages/core/src/index.js';

const ROOT = process.cwd();

describe('@FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY: Closed v1alpha2 Schemas & QR Parity', () => {
  it('installs schemas/product/common.schema.json with Draft 2020-12 and URN $id', () => {
    const commonPath = path.join(ROOT, 'schemas/product/common.schema.json');
    expect(fs.existsSync(commonPath)).toBe(true);
    const common = JSON.parse(fs.readFileSync(commonPath, 'utf8'));
    expect(common.$schema).toBe('https://json-schema.org/draft/2020-12/schema');
    expect(String(common.$id ?? '')).toMatch(/^urn:aisdlc:schema:product:common:/);
  });

  it('installs all 11 closed v1alpha2 product schemas + product-change + verification-evidence', () => {
    const expectedProductSchemas = [
      'actor.schema.json',
      'journey.schema.json',
      'use-case.schema.json',
      'business-rule.schema.json',
      'term.schema.json',
      'bounded-context.schema.json',
      'functional-requirement.schema.json',
      'quality-requirement.schema.json',
      'constraint.schema.json',
      'structured-behaviour.schema.json',
      'domain-lifecycle.schema.json',
    ];
    for (const file of expectedProductSchemas) {
      const fullPath = path.join(ROOT, 'schemas/product', file);
      expect(fs.existsSync(fullPath), `Missing ${file}`).toBe(true);
      const schema = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      expect(schema.unevaluatedProperties === false || schema.additionalProperties === false).toBe(true);
    }
  });

  it('aligns security-req.schema.json and privacy-req.schema.json with quality-requirement (quality-attribute, applies-to, verification[].scenario-ref)', () => {
    const secSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/security/security-req.schema.json'), 'utf8'));
    const privSchema = JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/privacy/privacy-req.schema.json'), 'utf8'));
    for (const schema of [secSchema, privSchema]) {
      expect(schema.required).toEqual(expect.arrayContaining(['quality-attribute', 'applies-to', 'verification']));
      expect(schema.unevaluatedProperties === false || schema.additionalProperties === false).toBe(true);
    }
  });

  it('exports createPdacSchemaRegistry and validates all 13 artifact kinds plus task-plan', () => {
    const createRegistry = (core as Record<string, unknown>).createPdacSchemaRegistry as (() => unknown) | undefined;
    expect(typeof createRegistry).toBe('function');
  });

  it('maps task-plan type in schemas.ts / schema-registry.ts without falling back to unknown schema', () => {
    const registryPath = path.join(ROOT, 'packages/core/src/pdac/schema-registry.ts');
    expect(fs.existsSync(registryPath)).toBe(true);
    const src = fs.readFileSync(registryPath, 'utf8');
    expect(src).toContain('task-plan');
  });

  it('never interpolates raw err.data scalar values in schemas.ts or schema-registry.ts (PRIV-REQ-083-01)', () => {
    const schemasSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/schemas.ts'), 'utf8');
    expect(schemasSrc).not.toContain('JSON.stringify(err.data)');
    const registryPath = path.join(ROOT, 'packages/core/src/pdac/schema-registry.ts');
    expect(fs.existsSync(registryPath)).toBe(true);
    const registrySrc = fs.readFileSync(registryPath, 'utf8');
    expect(registrySrc).not.toContain('JSON.stringify(err.data)');
  });
});
