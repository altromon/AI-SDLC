import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { collectCodingRulesBypassViolations } from '../../packages/core/src/verifiers/coding-rules-bypass.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let violations: string[] = [];

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'un repositorio con un stack soportado detectado en subdirectorios pero sin sus archivos de STACK_FILE_MAP en rootDir',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-069-f1-'));
      fs.mkdirSync(path.join(tmpDir, 'services', 'api'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'services', 'api', 'go.mod'), 'module example.com/api\n\ngo 1.22\n', 'utf-8');
    }
  );

  registry.when('se ejecuta collectCodingRulesBypassViolations o aisdlc verify friction', () => {
    violations = collectCodingRulesBypassViolations(tmpDir);
  });

  registry.then('se emite una violación [CODING-RULES-MISSING] por cada archivo estricto faltante y la verificación falla', () => {
    try {
      assert.ok(violations.length > 0);
      assert.ok(violations.some((v) => v.includes('[CODING-RULES-MISSING]') && v.includes('.golangci.yml')));
    } finally {
      cleanup();
    }
  });
}
