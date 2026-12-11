import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import {
  getCodingRulesFilesForStacks,
  VALID_CODING_RULE_STACKS,
} from '../../packages/core/src/init/coding-rules-templates.js';
import { collectCodingRulesBypassViolations } from '../../packages/core/src/verifiers/coding-rules-bypass.js';
import { POLYGLOT_EXCLUDED_DIR_SET } from '../../packages/core/src/verifiers/polyglot-registry.js';
import {
  verifyProgressiveFriction,
  type ProgressiveFrictionResult,
} from '../../packages/core/src/verifiers/progressive-friction.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let bypassViolations: string[] = [];
  let frictionRes: ProgressiveFrictionResult | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'a repository with active strict coding rules across supported stacks in VALID_CODING_RULE_STACKS',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-075-nom-'));
      fs.writeFileSync(path.join(tmpDir, 'go.mod'), 'module example.com/app\n\ngo 1.22\n', 'utf-8');
      for (const f of getCodingRulesFilesForStacks(['go'])) {
        const target = path.join(tmpDir, f.relPath);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, f.content, 'utf-8');
      }
      fs.mkdirSync(path.join(tmpDir, 'specs', 'changes', 'active', 'chg-patch'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'specs', 'changes', 'active', 'chg-patch', 'spec.md'),
        '---\nid: CHG-PATCH\nprofile: patch\n---\nPatch.\n',
        'utf-8'
      );
      assert.ok(VALID_CODING_RULE_STACKS.includes('go'));
    }
  );

  registry.given(
    'symlinks or excluded directories in POLYGLOT_EXCLUDED_DIR_SET and a patch touching only non-protected files',
    () => {
      fs.mkdirSync(path.join(tmpDir, 'node_modules', 'pkg'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'node_modules', 'pkg', 'tsconfig.json'), '{"compilerOptions":{"strict":false}}', 'utf-8');
      assert.ok(POLYGLOT_EXCLUDED_DIR_SET.has('node_modules'));
    }
  );

  registry.when('aisdlc verify friction executes collectCodingRulesBypassViolations and progressive friction checks', () => {
    bypassViolations = collectCodingRulesBypassViolations(tmpDir);
    frictionRes = verifyProgressiveFriction({
      rootDir: tmpDir,
      changeDir: path.join(tmpDir, 'specs', 'changes', 'active', 'chg-patch'),
      diffFiles: ['src/safe-fix.ts'],
    });
  });

  registry.then('walkFiles skips symlinks and excluded directories without errors', () => {
    assert.deepEqual(bypassViolations, []);
  });

  registry.then(
    'zero [CODING-RULES-BYPASS] or [ANTI-PATCH-BYPASS] violations are emitted and verification passes as COMPLIANT',
    () => {
      try {
        assert.ok(frictionRes);
        assert.equal(frictionRes.success, true);
        assert.deepEqual(frictionRes.violations, []);
      } finally {
        cleanup();
      }
    }
  );
}
