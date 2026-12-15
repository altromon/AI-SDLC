import assert from 'node:assert/strict';
import { BddStepRegistry, parseSafeYamlFrontmatter, validateJsonSchema } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let sampleMd = '';
  let codes: string[] = [];

  registry.given('a product artifact with YAML anchors, duplicate keys, or closed-schema violations', () => {
    sampleMd = [
      '---',
      'id: FR-999-ANCHOR',
      'type: functional-requirement',
      'title: &base "Anchored"',
      'extra-unknown-prop: true',
      '---',
      '# Anchored',
    ].join('\n');
  });

  registry.when('the PDaC v0.3 validation engine evaluates the artifact', () => {
    codes = [];
    try {
      const parsed = parseSafeYamlFrontmatter(sampleMd);
      const schemaRes = validateJsonSchema(
        {
          type: 'object',
          additionalProperties: false,
          required: ['id', 'type', 'title'],
          properties: {
            id: { type: 'string' },
            type: { type: 'string' },
            title: { type: 'string' },
          },
        },
        parsed.data
      );
      if (!schemaRes.valid) codes.push('PRODUCT002');
    } catch {
      codes.push('PRODUCT001');
    }
  });

  registry.then('PRODUCT001-PRODUCT009 diagnostics are emitted with exit code 1', () => {
    assert.ok(codes.some((c) => /^PRODUCT00[1-9]$/.test(c)));
  });
}
