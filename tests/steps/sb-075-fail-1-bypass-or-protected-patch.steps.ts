import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { PROTECTED_CODING_RULES_FILES } from '../../packages/core/src/init/coding-rules-templates.js';
import { collectCodingRulesBypassViolations } from '../../packages/core/src/verifiers/coding-rules-bypass.js';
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
    'a weakened compiler or linter config in any supported stack, a symlinked rule file, or a patch modifying specs/privacy/, packages/security/, privacy-policy.yaml, or PROTECTED_CODING_RULES_FILES',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-075-f1-'));
      fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ name: 'demo' }), 'utf-8');
      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.strict.json'),
        JSON.stringify({ compilerOptions: { strict: true, noImplicitAny: true } }),
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.json'),
        JSON.stringify({ compilerOptions: { strict: false, noImplicitAny: false } }),
        'utf-8'
      );
      fs.mkdirSync(path.join(tmpDir, 'specs', 'changes', 'active', 'chg-patch'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'specs', 'changes', 'active', 'chg-patch', 'spec.md'),
        '---\nid: CHG-PATCH\nprofile: patch\n---\nPatch.\n',
        'utf-8'
      );
      assert.ok(PROTECTED_CODING_RULES_FILES.length > 0);
    }
  );

  registry.when('aisdlc verify friction executes', () => {
    bypassViolations = collectCodingRulesBypassViolations(tmpDir);
    frictionRes = verifyProgressiveFriction({
      rootDir: tmpDir,
      changeDir: path.join(tmpDir, 'specs', 'changes', 'active', 'chg-patch'),
      diffFiles: ['privacy-policy.yaml'],
    });
  });

  registry.then(
    'collectCodingRulesBypassViolations emits [CODING-RULES-BYPASS] or verifyProgressiveFriction emits [ANTI-PATCH-BYPASS]',
    () => {
      assert.ok(bypassViolations.some((v) => v.includes('[CODING-RULES-BYPASS]')));
      assert.ok(frictionRes?.violations.some((v) => v.includes('[ANTI-PATCH-BYPASS]')));
    }
  );

  registry.then('aisdlc verify friction fails as BLOCKED', () => {
    try {
      assert.ok(frictionRes);
      assert.equal(frictionRes.success, false);
      assert.equal(frictionRes.bypassed, true);
    } finally {
      cleanup();
    }
  });
}
