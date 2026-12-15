import assert from 'node:assert/strict';
import { BddStepRegistry, parseSafeYamlFrontmatter, validateBilingualSections } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let artifactMd = '';
  let valid = false;

  registry.given('a product artifact with closed v1alpha2 frontmatter and homogeneous bilingual sections', () => {
    artifactMd = [
      '---',
      'id: FR-999-VALID',
      'type: functional-requirement',
      'status: active',
      '---',
      '## Requirement',
      'Valid English requirement.',
      '## Rationale',
      'Valid English rationale.',
    ].join('\n');
  });

  registry.when('the PDaC v0.3 validation engine evaluates the artifact', () => {
    const parsed = parseSafeYamlFrontmatter(artifactMd);
    const diags = validateBilingualSections('functional-requirement', parsed.body, 'specs/product/fr-valid.md');
    valid = parsed.data.status === 'active' && diags.length === 0;
  });

  registry.then('the artifact transitions to ACTIVE with zero diagnostic errors', () => {
    assert.equal(valid, true);
  });
}
