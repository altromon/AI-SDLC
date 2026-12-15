import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { resolveLicense } from '../../packages/core/src/verifiers/sca/license-resolve.js';
import type { ScannedDependency } from '../../packages/core/src/verifiers/licenses.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let result: ScannedDependency | null = null;
  let threw = false;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'una dependencia sin metadatos locales cuyo CLI está ausente, agota timeout o devuelve salida inválida',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-055-f1-'));
      fs.writeFileSync(path.join(tmpDir, 'Cargo.toml'), '[package]\nname = "demo"\nversion = "0.1.0"\n', 'utf-8');
    }
  );

  registry.when('el escáner SCA intenta resolver la licencia offline', () => {
    try {
      result = resolveLicense(
        {
          name: 'missing-crate',
          version: '0.1.0',
          license: 'UNKNOWN',
          ecosystem: 'cargo',
          manifestPath: path.join(tmpDir, 'Cargo.toml'),
          isDirect: true,
          vulnerabilities: [],
        },
        tmpDir
      );
    } catch {
      threw = true;
    }
  });

  registry.then('la dependencia se marca UNRESOLVED con un unresolvedReason explícito', () => {
    assert.equal(threw, false);
    assert.ok(result);
    assert.equal(result.spdxLicense, 'UNRESOLVED');
    assert.ok(typeof result.unresolvedReason === 'string' && result.unresolvedReason.length > 0);
  });

  registry.then('el escaneo no aborta ni descarga paquetes de red ni inventa licencias', () => {
    try {
      assert.equal(threw, false);
      assert.equal(result?.spdxLicense, 'UNRESOLVED');
    } finally {
      cleanup();
    }
  });
}
