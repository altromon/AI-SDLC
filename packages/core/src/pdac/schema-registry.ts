/**
 * AI-SDLC: Closed v1alpha2 PDaC Schema Registry
 * Compiles Draft 2020-12 schemas with common.schema.json $defs and
 * enforces zero scalar err.data interpolation (PRIV-REQ-083-01).
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import type { ErrorObject, ValidateFunction } from 'ajv';
import { STARTER_SCHEMAS_MAP } from '../init/starter-schemas.js';

export const PDAC_SCHEMA_KIND_MAP: Record<string, string> = {
  actor: 'schemas/product/actor.schema.json',
  journey: 'schemas/product/journey.schema.json',
  'use-case': 'schemas/product/use-case.schema.json',
  'business-rule': 'schemas/product/business-rule.schema.json',
  'domain-term': 'schemas/product/domain-term.schema.json',
  'bounded-context': 'schemas/product/bounded-context.schema.json',
  'functional-requirement': 'schemas/product/functional-requirement.schema.json',
  'quality-requirement': 'schemas/product/quality-requirement.schema.json',
  constraint: 'schemas/product/constraint.schema.json',
  'structured-behaviour': 'schemas/product/structured-behaviour.schema.json',
  'domain-lifecycle': 'schemas/product/domain-lifecycle.schema.json',
  'security-requirement': 'schemas/security/security-req.schema.json',
  'privacy-requirement': 'schemas/privacy/privacy-req.schema.json',
  'product-change': 'schemas/product/product-change.schema.json',
  'verification-evidence': 'schemas/product/verification-evidence.schema.json',
  'citation-sidecar': 'schemas/product/citation-sidecar.schema.json',
  config: 'schemas/product/config.schema.json',
  'task-plan': 'schemas/sdd/tasks.schema.json',
};

export interface PdacSchemaError {
  path: string;
  keyword: string;
  message: string;
}

export interface PdacSchemaValidationResult {
  valid: boolean;
  errors: PdacSchemaError[];
}

export interface PdacSchemaRegistry {
  supportedKinds(): string[];
  getSchema(kind: string): Record<string, unknown> | null;
  validate(kind: string, data: unknown): PdacSchemaValidationResult;
}

export function loadSchemaJson(relPath: string, rootDir: string): Record<string, unknown> | null {
  const candidates = [path.join(rootDir, relPath), path.join(process.cwd(), relPath)];
  for (const full of candidates) {
    if (fs.existsSync(full)) {
      try {
        return JSON.parse(fs.readFileSync(full, 'utf8')) as Record<string, unknown>;
      } catch {
        // Fall through to embedded starter schema
      }
    }
  }
  const embedded = STARTER_SCHEMAS_MAP[relPath];
  return embedded ? (embedded as Record<string, unknown>) : null;
}

export function formatRegistryError(err: ErrorObject): PdacSchemaError {
  const pointer = err.instancePath || '/';
  const params = err.params as Record<string, unknown>;
  let message = err.message ?? 'schema validation failed';
  if (err.keyword === 'required' && typeof params?.missingProperty === 'string') {
    message = `missing required property '${params.missingProperty}'`;
  } else if (err.keyword === 'additionalProperties' && typeof params?.additionalProperty === 'string') {
    message = `disallowed property '${params.additionalProperty}'`;
  } else if (err.keyword === 'enum' && Array.isArray(params?.allowedValues)) {
    message = `must be one of [${params.allowedValues.join(', ')}]`;
  }
  return { path: pointer, keyword: err.keyword, message };
}

export function createAjvWithCommon(rootDir: string): InstanceType<typeof import('ajv').default> {
  const ajv = new (Ajv2020 as unknown as typeof import('ajv').default)({
    allErrors: true,
    strict: false,
    validateFormats: true,
    verbose: false,
  });
  (addFormats as unknown as (instance: unknown) => void)(ajv);
  const common = loadSchemaJson('schemas/product/common.schema.json', rootDir);
  if (common) {
    ajv.addSchema(common);
  }
  return ajv;
}

export function compileValidatorForKind(
  ajv: InstanceType<typeof import('ajv').default>,
  compiled: Map<string, ValidateFunction>,
  kind: string,
  rootDir: string
): ValidateFunction | null {
  const existing = compiled.get(kind);
  if (existing) return existing;
  const relPath = PDAC_SCHEMA_KIND_MAP[kind];
  if (!relPath) return null;
  const schema = loadSchemaJson(relPath, rootDir);
  if (!schema) return null;
  const id = typeof schema.$id === 'string' ? schema.$id : undefined;
  const fn = (id ? ajv.getSchema(id) : undefined) ?? ajv.compile(schema);
  compiled.set(kind, fn);
  return fn;
}

export function validateWithRegistry(
  ajv: InstanceType<typeof import('ajv').default>,
  compiled: Map<string, ValidateFunction>,
  kind: string,
  data: unknown,
  rootDir: string
): PdacSchemaValidationResult {
  const fn = compileValidatorForKind(ajv, compiled, kind, rootDir);
  if (!fn) {
    return { valid: false, errors: [{ path: '/', keyword: 'unknownKind', message: `unsupported artifact kind '${kind}'` }] };
  }
  const valid = fn(data);
  if (valid || !fn.errors) return { valid: true, errors: [] };
  return { valid: false, errors: fn.errors.map(formatRegistryError) };
}

/**
 * Creates a Draft 2020-12 PDaC schema registry for all 13 governed artifact kinds plus task-plan.
 */
export function createPdacSchemaRegistry(rootDir: string = process.cwd()): PdacSchemaRegistry {
  const ajv = createAjvWithCommon(rootDir);
  const compiled = new Map<string, ValidateFunction>();

  return {
    supportedKinds: () => Object.keys(PDAC_SCHEMA_KIND_MAP),
    getSchema: (kind: string) => {
      const relPath = PDAC_SCHEMA_KIND_MAP[kind];
      return relPath ? loadSchemaJson(relPath, rootDir) : null;
    },
    validate: (kind: string, data: unknown) => validateWithRegistry(ajv, compiled, kind, data, rootDir),
  };
}
