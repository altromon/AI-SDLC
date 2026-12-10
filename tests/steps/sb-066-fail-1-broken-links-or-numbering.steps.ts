import assert from 'node:assert/strict';
import { BddStepRegistry } from '../../packages/core/src/index.js';

function validateRulesAndSkillsConsistency(skillContent: string, rulesContent: string): string[] {
  const errors: string[] = [];
  if (/\.\.\/agent-[^/]+\/SKILL\.md/.test(skillContent)) {
    errors.push('Broken relative agent skill link: ../agent-*/SKILL.md');
  }
  const headingMatch = rulesContent.match(/The (\d+) Unbreakable Commandments/);
  const items = rulesContent.match(/^\d+\.\s+\*\*/gm) ?? [];
  if (headingMatch && Number(headingMatch[1]) !== items.length) {
    errors.push(`Commandment count mismatch: heading=${headingMatch[1]}, actual=${items.length}`);
  }
  const nums = items.map((line) => Number(line.match(/^(\d+)\./)?.[1] ?? 0));
  if (new Set(nums).size !== nums.length) {
    errors.push('Duplicate commandment numbering detected');
  }
  return errors;
}

export function registerSteps(registry: BddStepRegistry): void {
  let badSkill = '';
  let badRules = '';
  let violations: string[] = [];

  registry.given(
    'un archivo .agent/skills/*/SKILL.md con enlace ../agent-*/SKILL.md o reglas con numeración duplicada o conteo erróneo',
    () => {
      badSkill = 'See [developer](../agent-developer/SKILL.md)';
      badRules = '## The 6 Unbreakable Commandments\n\n1. **One**\n1. **Two**\n';
    }
  );

  registry.when('se ejecuta la verificación de consistencia de reglas y skills', () => {
    violations = validateRulesAndSkillsConsistency(badSkill, badRules);
  });

  registry.then('la verificación detecta la desviación y falla reportando el enlace roto o la discrepancia de numeración', () => {
    assert.ok(violations.length >= 2);
    assert.ok(violations.some((v) => v.includes('Broken relative agent skill link')));
    assert.ok(violations.some((v) => v.includes('mismatch') || v.includes('Duplicate')));
  });
}
