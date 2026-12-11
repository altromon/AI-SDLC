import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import {
  buildCycloneDxComponent,
  buildCycloneDxVulnerabilities,
  generateCycloneDxSbom,
} from '../../packages/core/src/verifiers/sca/sbom.js';
import { scanWithNativeFs } from '../../packages/core/src/verifiers/sca/scanner.js';
import type { ScannedDependency, ScaVulnerability } from '../../packages/core/src/verifiers/licenses.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let scanned: ScannedDependency[] = [];
  let sbom: ReturnType<typeof generateCycloneDxSbom> | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'un proyecto Maven con licencia raíz Apache-2.0 y dependencias de ecosistemas conocidos con vulnerabilidades',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-054-nom-'));
      fs.writeFileSync(
        path.join(tmpDir, 'pom.xml'),
        `<project>
  <groupId>com.example</groupId>
  <artifactId>demo</artifactId>
  <version>1.0.0</version>
  <licenses><license><name>Apache-2.0</name></license></licenses>
  <dependencies>
    <!-- <license><name>MIT</name></license> -->
    <dependency>
      <groupId>org.apache.commons</groupId>
      <artifactId>commons-lang3</artifactId>
      <version>3.12.0</version>
    </dependency>
  </dependencies>
</project>`,
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify({ name: 'demo', version: '1.0.0', license: 'Apache-2.0', dependencies: { lodash: '4.17.21' } }),
        'utf-8'
      );
    }
  );

  registry.when('se ejecuta el escaneo SCA y se genera el SBOM CycloneDX', () => {
    scanned = scanWithNativeFs(tmpDir);
    sbom = generateCycloneDxSbom(scanned, { projectName: 'demo', projectVersion: '1.0.0' });
  });

  registry.then(
    'ninguna dependencia hereda la licencia del proyecto raíz ni acepta comentarios XML como licencia',
    () => {
      const mavenDep = scanned.find((d) => d.name.includes('commons-lang3'));
      assert.ok(mavenDep, 'Maven dependency should be detected');
      assert.notEqual(mavenDep.spdxLicense, 'Apache-2.0');
      assert.notEqual(mavenDep.spdxLicense, 'MIT');
      assert.ok(mavenDep.spdxLicense === 'UNKNOWN' || mavenDep.spdxLicense === 'UNRESOLVED');
    }
  );

  registry.then(
    'cada vulnerabilities[].affects[].ref coincide con el PURL codificado del ecosistema real del componente',
    () => {
      try {
        assert.ok(sbom);
        const mavenDep = scanned.find((d) => d.name.includes('commons-lang3'))!;
        const comp = buildCycloneDxComponent(mavenDep);
        assert.ok(comp.purl.startsWith('pkg:maven/'));
        const vuln: ScaVulnerability = {
          id: 'CVE-2023-0001',
          packageName: mavenDep.name,
          installedVersion: mavenDep.version,
          ecosystem: 'maven',
          severity: 'HIGH',
          purl: mavenDep.purl,
        };
        const vulns = buildCycloneDxVulnerabilities([vuln]);
        assert.ok(vulns.length > 0);
        assert.equal(vulns[0]?.affects?.[0]?.ref, comp.purl);
      } finally {
        cleanup();
      }
    }
  );
}
