import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import {
  detectProjectStacks,
  getCodingRulesFilesForStacks,
  type CodingRuleStack,
} from '../../packages/core/src/init/coding-rules-templates.js';
import { collectCodingRulesBypassViolations } from '../../packages/core/src/verifiers/coding-rules-bypass.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let stacks: CodingRuleStack[] = [];
  let violations: string[] = [];

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'un repositorio con manifiestos anidados en subdirectorios como src/App/App.csproj y services/api/go.mod',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-069-nom-'));
      fs.mkdirSync(path.join(tmpDir, 'src', 'App'), { recursive: true });
      fs.mkdirSync(path.join(tmpDir, 'services', 'api'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'src', 'App', 'App.csproj'), '<Project Sdk="Microsoft.NET.Sdk"/>', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'services', 'api', 'go.mod'), 'module example.com/api\n\ngo 1.22\n', 'utf-8');
    }
  );

  registry.when('se ejecutan detectProjectStacks, aisdlc init o aisdlc migrate y collectCodingRulesBypassViolations', () => {
    stacks = detectProjectStacks(tmpDir);
    const files = getCodingRulesFilesForStacks(stacks);
    for (const f of files) {
      const target = path.join(tmpDir, f.relPath);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, f.content, 'utf-8');
    }
    violations = collectCodingRulesBypassViolations(tmpDir);
  });

  registry.then('todos los stacks anidados son detectados y sus archivos de STACK_FILE_MAP se despliegan en rootDir', () => {
    assert.ok(stacks.includes('dotnet'));
    assert.ok(stacks.includes('go'));
    assert.ok(fs.existsSync(path.join(tmpDir, '.golangci.yml')));
    assert.ok(fs.existsSync(path.join(tmpDir, 'Directory.Build.props')));
  });

  registry.then('collectCodingRulesBypassViolations retorna cero violaciones cuando las reglas están intactas', () => {
    try {
      assert.deepEqual(violations, []);
    } finally {
      cleanup();
    }
  });
}
