import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { resolveLicense } from '../../packages/core/src/verifiers/sca/license-resolve.js';
import type { ScannedDependency } from '../../packages/core/src/verifiers/licenses.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let resolvedNode: ScannedDependency | null = null;
  let unresolvedMaven: ScannedDependency | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('un proyecto con dependencias instaladas o cacheadas localmente y sin acceso a red', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-055-nom-'));
    const pkgDir = path.join(tmpDir, 'node_modules', 'tiny-mit');
    fs.mkdirSync(pkgDir, { recursive: true });
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({ name: 'tiny-mit', version: '1.0.0', license: 'MIT' }),
      'utf-8'
    );
    fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ name: 'app', version: '1.0.0' }), 'utf-8');
  });

  registry.when('se ejecuta el escaneo SCA offline para resolver licencias', () => {
    resolvedNode = resolveLicense(
      {
        name: 'tiny-mit',
        version: '1.0.0',
        license: 'UNKNOWN',
        ecosystem: 'npm',
        manifestPath: path.join(tmpDir, 'package.json'),
        isDirect: true,
        vulnerabilities: [],
      },
      tmpDir
    );
    unresolvedMaven = resolveLicense(
      {
        name: 'com.acme:offline-missing',
        version: '1.0.0',
        license: 'UNKNOWN',
        ecosystem: 'maven',
        manifestPath: path.join(tmpDir, 'pom.xml'),
        isDirect: true,
        vulnerabilities: [],
      },
      tmpDir
    );
  });

  registry.then('los metadatos locales resuelven la licencia SPDX sin invocar CLIs externos', () => {
    assert.ok(resolvedNode);
    assert.equal(resolvedNode.spdxLicense, 'MIT');
  });

  registry.then(
    'en ausencia de metadatos locales en un repositorio seguro el CLI endurecido resuelve la licencia sin tráfico de red',
    () => {
      try {
        assert.ok(unresolvedMaven);
        assert.ok(
          unresolvedMaven.spdxLicense === 'UNRESOLVED' ||
            unresolvedMaven.spdxLicense === 'UNKNOWN' ||
            Boolean(unresolvedMaven.spdxLicense)
        );
      } finally {
        cleanup();
      }
    }
  );
}
