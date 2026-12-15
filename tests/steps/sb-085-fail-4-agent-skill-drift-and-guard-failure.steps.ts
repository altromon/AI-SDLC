import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry, initProject, verifySkillsIntegrity } from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let driftedFail = false;
  let syncedPass = false;

  registry.given('an IDE agent config, skill reference, rule file, or post-edit guard that has drifted from canonical PDaC v0.3 templates', () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-085-fail4-'));
    initProject({ rootDir: tmpDir, targetDir: tmpDir, ci: 'github', agents: 'all', architecture: 'minimal' });
    const skillPath = path.join(tmpDir, '.agent/skills/aisdlc-increment/SKILL.md');
    if (fs.existsSync(skillPath)) {
      fs.writeFileSync(skillPath, '# Drifted Skill\n', 'utf-8');
    }
  });

  registry.when('aisdlc verify skills and agent-native-configs-drift.spec.ts execute', () => {
    try {
      const before = verifySkillsIntegrity(tmpDir);
      driftedFail = !before.success;
      initProject({ rootDir: tmpDir, targetDir: tmpDir, ci: 'github', agents: 'all', architecture: 'minimal', force: true });
      const after = verifySkillsIntegrity(tmpDir);
      syncedPass = after.success;
    } finally {
      if (tmpDir && fs.existsSync(tmpDir)) {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    }
  });

  registry.then('drift verification fails with a non-zero exit status identifying the drifted agent, skill, or rule file', () => {
    assert.equal(driftedFail, true);
  });

  registry.then('running aisdlc sync restores exact parity across all 10 agents and 8 skills', () => {
    assert.equal(syncedPass, true);
  });
}
