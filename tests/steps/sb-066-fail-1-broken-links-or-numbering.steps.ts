import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, verifySkillsIntegrity, type SkillIntegrityResult } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let result: SkillIntegrityResult | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };
  process.once('exit', cleanup);

  registry.given(
    'un archivo .agent/skills/*/SKILL.md con enlace ../agent-*/SKILL.md o reglas con numeración duplicada o conteo erróneo',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-066-fail1-'));
      const skillDir = path.join(tmpDir, '.agent', 'skills', 'sample-skill');
      fs.mkdirSync(skillDir, { recursive: true });
      fs.writeFileSync(
        path.join(skillDir, 'SKILL.md'),
        [
          '---',
          'name: sample-skill',
          'description: Sample skill with broken reference link for verification',
          '---',
          '',
          'See [broken](./references/missing-guide.md) and [agent](../agent-developer/SKILL.md).',
          '',
        ].join('\n'),
        'utf-8'
      );
    }
  );

  registry.when('se ejecuta la verificación de consistencia de reglas y skills', () => {
    result = verifySkillsIntegrity(tmpDir);
  });

  registry.then('la verificación detecta la desviación y falla reportando el enlace roto o la discrepancia de numeración', () => {
    try {
      assert.ok(result);
      assert.equal(result.success, false);
      assert.equal(result.checkedSkills, 1);
      assert.ok(
        result.violations.some(
          (v) => v.code === 'BROKEN_REFERENCE' && v.skillFile === '.agent/skills/sample-skill/SKILL.md'
        )
      );
    } finally {
      cleanup();
    }
  });
}
