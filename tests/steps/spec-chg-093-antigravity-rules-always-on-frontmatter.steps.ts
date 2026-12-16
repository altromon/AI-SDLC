/**
 * Cites: SPEC-CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER, UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
 * Tag: @CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER @patch @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BddStepRegistry, parseSafeYamlObject } from '../../packages/core/src/index.js';
import { STARTER_ANTIGRAVITY_RULES } from '../../packages/core/src/init/agent-templates.js';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

function assertAlwaysOnFrontmatterAndContextBudget(content: string, label: string): void {
  const match = content.match(FRONTMATTER_RE);
  assert.ok(match, `${label} must start with valid YAML frontmatter delimited by ---`);
  const parseResult = parseSafeYamlObject(match[1], label);
  assert.ok(
    parseResult.ok &&
      parseResult.data !== null &&
      typeof parseResult.data === 'object' &&
      !Array.isArray(parseResult.data),
    `${label} frontmatter must parse as a plain YAML object: ${parseResult.diagnostics.map((d) => d.message).join('; ')}`
  );
  const record = parseResult.data as Record<string, unknown>;
  assert.strictEqual(
    record.trigger,
    'always_on',
    `${label} frontmatter must declare trigger: always_on`
  );
  assert.ok(
    typeof record.description === 'string' && record.description.trim().length > 0,
    `${label} frontmatter must declare a non-empty description`
  );
  assert.ok(
    content.includes('## 6. Context Budget Rule (MCP-First)'),
    `${label} must preserve "## 6. Context Budget Rule (MCP-First)"`
  );
  assert.ok(
    content.includes('query_code_graph'),
    `${label} must preserve "query_code_graph"`
  );
}

export function registerSteps(registry: BddStepRegistry): void {
  let diskRulesPath = '';
  let diskRulesContent = '';
  let starterRulesContent = '';

  registry.given(
    'the system exhibits the defect identified in "Add trigger: always_on YAML frontmatter to Antigravity ai-sdlc.md and STARTER_ANTIGRAVITY_RULES"',
    () => {
      diskRulesPath = path.resolve(process.cwd(), '.agent/rules/ai-sdlc.md');
      assert.ok(fs.existsSync(diskRulesPath), '.agent/rules/ai-sdlc.md must exist');
    }
  );

  registry.when('the patch fix is applied', () => {
    diskRulesContent = fs.readFileSync(diskRulesPath, 'utf-8');
    starterRulesContent = STARTER_ANTIGRAVITY_RULES;
  });

  registry.then('the anomalous behavior is resolved and verification passes', () => {
    assertAlwaysOnFrontmatterAndContextBudget(diskRulesContent, '.agent/rules/ai-sdlc.md');
    assertAlwaysOnFrontmatterAndContextBudget(starterRulesContent, 'STARTER_ANTIGRAVITY_RULES');
  });
}
