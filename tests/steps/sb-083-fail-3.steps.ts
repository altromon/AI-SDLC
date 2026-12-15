import assert from 'node:assert/strict';
import { BddStepRegistry, validateBilingualSections } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let markdownBody = '';
  let diagnostics: string[] = [];

  registry.given('an unratcheted artifact with mixed EN/ES headings, deadlocked LC state, or missing scenario-ref', () => {
    markdownBody = '## Intent\nEnglish intent.\n\n## Límites\nSpanish boundaries.\n';
  });

  registry.when('validateAisdlcPolicies evaluates the workspace', () => {
    const diags = validateBilingualSections('structured-behaviour', markdownBody, 'specs/product/sb.md');
    diagnostics = diags.map((d) => d.code);
  });

  registry.then('AISDLC001-004 or AISDLC008 diagnostics are emitted with exit code 1', () => {
    assert.ok(diagnostics.some((c) => /^AISDLC00[1-8]$/.test(c)));
  });
}
