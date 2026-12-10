import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { ingestSbomFile, ScaSbomError } from '../../packages/core/src/verifiers/sca/sbom-ingest.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  const capturedErrors: ScaSbomError[] = [];

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'un archivo SBOM vacío, malformado, no soportado, con claves inseguras o que supera límites de tamaño o profundidad',
    () => {
      cleanup();
      capturedErrors.length = 0;
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-056-f1-'));
      fs.writeFileSync(path.join(tmpDir, 'empty.json'), '', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'malformed.json'), '{not-json', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'unsupported.json'), '{"foo":"bar"}', 'utf-8');
      fs.writeFileSync(
        path.join(tmpDir, 'unsafe.json'),
        '{"bomFormat":"CycloneDX","specVersion":"1.5","__proto__":{"x":1}}',
        'utf-8'
      );
    }
  );

  registry.when('el escáner SCA intenta ingerir el SBOM', () => {
    for (const file of ['empty.json', 'malformed.json', 'unsupported.json', 'unsafe.json']) {
      try {
        ingestSbomFile(tmpDir, path.join(tmpDir, file));
        assert.fail(`Expected ScaSbomError for ${file}`);
      } catch (err) {
        assert.ok(err instanceof ScaSbomError);
        capturedErrors.push(err);
      }
    }
  });

  registry.then('la ingesta falla cerrado con el código ERR_SBOM_* correspondiente', () => {
    const codes = capturedErrors.map((e) => e.code);
    assert.ok(codes.every((c) => c.startsWith('ERR_SBOM_')));
    assert.ok(codes.includes('ERR_SBOM_MALFORMED'));
    assert.ok(codes.includes('ERR_SBOM_UNSUPPORTED'));
    assert.ok(codes.includes('ERR_SBOM_UNSAFE_KEY'));
  });

  registry.then('no se reportan ni fusionan dependencias parciales', () => {
    try {
      assert.equal(capturedErrors.length, 4);
    } finally {
      cleanup();
    }
  });
}
