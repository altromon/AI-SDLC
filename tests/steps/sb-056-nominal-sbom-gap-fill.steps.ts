import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { ingestSbomFile } from '../../packages/core/src/verifiers/sca/sbom-ingest.js';
import { parseIngestedSbom } from '../../packages/core/src/verifiers/sca/sbom-parse.js';
import { mergeSbomGaps } from '../../packages/core/src/verifiers/sca/scanner.js';
import type { ScannedDependency } from '../../packages/core/src/verifiers/licenses.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let sbomPath = '';
  let localDeps: ScannedDependency[] = [];
  let merged: ScannedDependency[] = [];

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('un SBOM CycloneDX o SPDX válido dentro de la raíz del proyecto', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-056-nom-'));
    sbomPath = path.join(tmpDir, 'sbom.cdx.json');
    fs.writeFileSync(
      sbomPath,
      JSON.stringify({
        bomFormat: 'CycloneDX',
        specVersion: '1.5',
        components: [
          { name: 'gap-pkg', version: '1.0.0', purl: 'pkg:npm/gap-pkg@1.0.0', licenses: [{ license: { id: 'MIT' } }] },
          { name: 'already-ok', version: '2.0.0', purl: 'pkg:npm/already-ok@2.0.0', licenses: [{ license: { id: 'GPL-3.0-only' } }] },
          { name: 'no-lic', version: '0.1.0', purl: 'pkg:npm/no-lic@0.1.0', licenses: [{ license: { id: 'NOASSERTION' } }] },
        ],
      }),
      'utf-8'
    );
  });

  registry.given('dependencias donde unas están UNRESOLVED localmente y otras ya resueltas localmente', () => {
    localDeps = [
      { name: 'gap-pkg', version: '1.0.0', purl: 'pkg:npm/gap-pkg@1.0.0', spdxLicense: 'UNRESOLVED', ecosystem: 'npm', isDirect: true, vulnerabilities: [] },
      { name: 'already-ok', version: '2.0.0', purl: 'pkg:npm/already-ok@2.0.0', spdxLicense: 'Apache-2.0', ecosystem: 'npm', isDirect: true, vulnerabilities: [] },
      { name: 'no-lic', version: '0.1.0', purl: 'pkg:npm/no-lic@0.1.0', spdxLicense: 'UNKNOWN', ecosystem: 'npm', isDirect: true, vulnerabilities: [] },
    ];
  });

  registry.when('se ejecuta el escaneo SCA con --sbom indicando la ruta explícita', () => {
    const doc = ingestSbomFile(tmpDir, sbomPath);
    const comps = parseIngestedSbom(doc);
    merged = mergeSbomGaps(localDeps, comps).dependencies;
  });

  registry.then('las dependencias UNRESOLVED adoptan la licencia del SBOM con procedencia sbom-declared', () => {
    const gap = merged.find((d) => d.name === 'gap-pkg');
    assert.ok(gap);
    assert.equal(gap.spdxLicense, 'MIT');
    assert.equal(gap.provenance, 'sbom-declared');
  });

  registry.then('las dependencias ya resueltas localmente conservan su licencia local sin sobrescritura', () => {
    const ok = merged.find((d) => d.name === 'already-ok');
    assert.ok(ok);
    assert.equal(ok.spdxLicense, 'Apache-2.0');
  });

  registry.then('los componentes sin licencia o con NOASSERTION, NONE o LicenseRef-* quedan como UNKNOWN', () => {
    try {
      const noLic = merged.find((d) => d.name === 'no-lic');
      assert.ok(noLic);
      assert.equal(noLic.spdxLicense, 'UNKNOWN');
    } finally {
      cleanup();
    }
  });
}
