import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { ingestSbomFile, ScaSbomError } from '../../packages/core/src/verifiers/sca/sbom-ingest.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let outsideDir = '';
  let outsideErr: ScaSbomError | null = null;
  let missingErr: ScaSbomError | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
    if (outsideDir && fs.existsSync(outsideDir)) {
      fs.rmSync(outsideDir, { recursive: true, force: true });
      outsideDir = '';
    }
  };

  registry.given(
    'una ruta --sbom que apunta fuera de la raíz del proyecto o a un archivo inexistente o no regular',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-056-f2-root-'));
      outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-056-f2-ext-'));
      fs.writeFileSync(path.join(outsideDir, 'secret.json'), '{"bomFormat":"CycloneDX"}', 'utf-8');
    }
  );

  registry.when('se invoca la ingesta de SBOM en el escáner SCA', () => {
    try {
      ingestSbomFile(tmpDir, path.join(outsideDir, 'secret.json'));
      assert.fail('Expected ERR_SBOM_PATH_OUTSIDE_ROOT');
    } catch (err) {
      assert.ok(err instanceof ScaSbomError);
      outsideErr = err;
    }
    try {
      ingestSbomFile(tmpDir, path.join(tmpDir, 'nonexistent.json'));
      assert.fail('Expected ERR_SBOM_NOT_FOUND');
    } catch (err) {
      assert.ok(err instanceof ScaSbomError);
      missingErr = err;
    }
  });

  registry.then('el sistema rechaza la ruta con ERR_SBOM_PATH_OUTSIDE_ROOT o ERR_SBOM_NOT_FOUND', () => {
    assert.equal(outsideErr?.code, 'ERR_SBOM_PATH_OUTSIDE_ROOT');
    assert.equal(missingErr?.code, 'ERR_SBOM_NOT_FOUND');
  });

  registry.then('no se lee ningún archivo externo ni se emiten resultados parciales', () => {
    try {
      assert.ok(outsideErr && missingErr);
    } finally {
      cleanup();
    }
  });
}
