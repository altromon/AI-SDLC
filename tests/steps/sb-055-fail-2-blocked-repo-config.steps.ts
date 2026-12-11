import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { runSafe, type SafeExecResult } from '../../packages/core/src/verifiers/sca/safe-exec.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let execResult: SafeExecResult | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'un repositorio con archivos bloqueantes como .mvn/extensions.xml, .pnpmfile.cjs o .cargo/config.toml',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-055-f2-'));
      fs.mkdirSync(path.join(tmpDir, '.mvn'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, '.mvn', 'extensions.xml'), '<extensions/>', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'pom.xml'), '<project/>', 'utf-8');
    }
  );

  registry.when('el escáner SCA evalúa la resolución por CLI', () => {
    execResult = runSafe('mvn', tmpDir, tmpDir);
  });

  registry.then('el CLI externo es rechazado sin ejecutarse', () => {
    assert.ok(execResult);
    assert.equal(execResult.ok, false);
  });

  registry.then('la dependencia sin metadatos locales queda UNRESOLVED con motivo blocked_by_repo_config', () => {
    try {
      assert.ok(execResult && !execResult.ok);
      assert.equal(execResult.reason, 'blocked_by_repo_config');
    } finally {
      cleanup();
    }
  });
}
