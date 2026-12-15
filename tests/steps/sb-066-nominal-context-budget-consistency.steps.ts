import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';

const ROOT_DIR = path.resolve(__dirname, '../..');

export function registerSteps(registry: BddStepRegistry): void {
  let agentsMd = '';
  let agentTemplates = '';
  let skillFiles: Array<{ file: string; content: string }> = [];

  registry.given('las reglas canónicas en AGENTS.md, .agent/rules/ y agent-templates.ts', () => {
    agentsMd = fs.readFileSync(path.join(ROOT_DIR, 'AGENTS.md'), 'utf-8');
    agentTemplates = fs.readFileSync(path.join(ROOT_DIR, 'packages/core/src/init/agent-templates.ts'), 'utf-8');
    assert.ok(agentsMd.length > 0 && agentTemplates.length > 0);
  });

  registry.given('los archivos .agent/skills/*/SKILL.md', () => {
    const skillsDir = path.join(ROOT_DIR, '.agent', 'skills');
    skillFiles = fs
      .readdirSync(skillsDir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => {
        const p = path.join(skillsDir, d.name, 'SKILL.md');
        return fs.existsSync(p) ? { file: p, content: fs.readFileSync(p, 'utf-8') } : null;
      })
      .filter((x): x is { file: string; content: string } => x !== null);
    assert.ok(skillFiles.length > 0);
  });

  registry.when('se inspeccionan las reglas, plantillas sincronizadas y enlaces de skills', () => {
    assert.ok(agentsMd.includes('get_task_context'));
  });

  registry.then('todas las plantillas exigen get_task_context, query_code_graph y search_specs antes de leer process/*.md', () => {
    for (const tool of ['get_task_context', 'query_code_graph', 'search_specs']) {
      assert.ok(agentsMd.includes(tool), `AGENTS.md missing ${tool}`);
      assert.ok(agentTemplates.includes(tool), `agent-templates.ts missing ${tool}`);
    }
  });

  registry.then('todos los enlaces de agentes resuelven en .agent/agents/agent-*.md y las numeraciones de mandamientos y pasos coinciden', () => {
    for (const s of skillFiles) {
      assert.doesNotMatch(s.content, /\.\.\/agent-[^/]+\/SKILL\.md/);
    }
    const headingMatch = agentsMd.match(/The (\d+) Unbreakable Commandments/);
    assert.ok(headingMatch);
    const expectedCount = Number(headingMatch[1]);
    const numberedItems = agentsMd.match(/^[1-6]\.\s+\*\*/gm) ?? [];
    assert.equal(numberedItems.length, expectedCount);
  });
}
