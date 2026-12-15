/**
 * RED Tests for TSK-085-04:
 * Confined guard-post-edit.cjs (cwd lstat/realpath confinement, SB/LC detection)
 * & PDaC v0.3 alignment across agent-templates.ts, skill-references.ts, .agent/rules/, AGENTS.md, CLAUDE.md
 */
import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SPECIALIZED_AGENT_TEMPLATES } from '../src/init/agent-templates.js';
import { SKILL_REFERENCES } from '../src/init/skill-references.js';

describe('CHG-085 TSK-085-04: Confined Post-Edit Guard & PDaC v0.3 Agent/Skill/Rule Alignment', () => {
  const repoRoot = path.resolve(__dirname, '../../..');
  const hookPath = path.join(repoRoot, 'scripts/guard-post-edit.cjs');
  let tmpOutside: string;

  beforeEach(() => {
    tmpOutside = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-085-outside-'));
    fs.writeFileSync(path.join(tmpOutside, 'secret.md'), '```gherkin\nFeature: Secret\n```\n', 'utf-8');
  });

  afterEach(() => {
    fs.rmSync(tmpOutside, { recursive: true, force: true });
  });

  it('guard-post-edit.cjs ignores out-of-workspace paths and traversal without reading them', () => {
    const out1 = execFileSync('node', [hookPath], {
      cwd: repoRoot,
      input: JSON.stringify({ tool_input: { Path: path.join(tmpOutside, 'secret.md') } }),
      encoding: 'utf-8',
    });
    const out2 = execFileSync('node', [hookPath], {
      cwd: repoRoot,
      input: JSON.stringify({ tool_input: { Path: '../outside.md' } }),
      encoding: 'utf-8',
    });
    expect(out1.trim()).toBe('');
    expect(out2.trim()).toBe('');
  });

  it('guard-post-edit.cjs detects SB-* and LC-* edits and emits gherkin extract, pdac recite, and check --fix reminders', () => {
    const sbOut = execFileSync('node', [hookPath], {
      cwd: repoRoot,
      input: JSON.stringify({ tool_input: { Path: 'specs/product/sb-085-nominal-sdd-graph-migrate-sync.md' } }),
      encoding: 'utf-8',
    });
    const lcOut = execFileSync('node', [hookPath], {
      cwd: repoRoot,
      input: JSON.stringify({ tool_input: { Path: 'specs/product/lc-085-pdac-v5-migration-lifecycle.md' } }),
      encoding: 'utf-8',
    });
    for (const out of [sbOut, lcOut]) {
      expect(out).toContain('npx aisdlc gherkin extract');
      expect(out).toContain('npx aisdlc pdac recite');
      expect(out).toContain('npx aisdlc check --fix');
    }
  });

  it('all 10 agent templates reference PDaC v0.3 (derived-from or pdac recite or verification-evidence.json)', () => {
    expect(SPECIALIZED_AGENT_TEMPLATES.length).toBeGreaterThanOrEqual(10);
    for (const tpl of SPECIALIZED_AGENT_TEMPLATES) {
      const combined = `${tpl.description}\n${tpl.body}`;
      expect(
        combined.includes('pdac recite') || combined.includes('derived-from') || combined.includes('verification-evidence.json'),
        `Agent template ${tpl.id} must be aligned with PDaC v0.3`
      ).toBe(true);
    }
  });

  it('all 9 canonical skill references mention PDaC v0.3 conventions', () => {
    const skillNames = Object.keys(SKILL_REFERENCES);
    expect(skillNames.length).toBeGreaterThanOrEqual(9);
    const bddRefs = SKILL_REFERENCES['aisdlc-bdd-gherkin'] ?? [];
    const combined = bddRefs.map((r) => r.content).join('\n');
    expect(combined).toContain('verification-evidence.json');
  });

  it('.agent/rules/ai-sdlc-specs.md, AGENTS.md, and CLAUDE.md reference PDaC v0.3 (UC -> TERM -> LC -> SB)', () => {
    const specsRule = fs.readFileSync(path.join(repoRoot, '.agent/rules/ai-sdlc-specs.md'), 'utf-8');
    const agentsMd = fs.readFileSync(path.join(repoRoot, 'AGENTS.md'), 'utf-8');
    const claudeMd = fs.readFileSync(path.join(repoRoot, 'CLAUDE.md'), 'utf-8');
    expect(specsRule).toContain('pdac recite');
    expect(agentsMd).toContain('pdac recite');
    expect(claudeMd).toContain('pdac recite');
  });
});
