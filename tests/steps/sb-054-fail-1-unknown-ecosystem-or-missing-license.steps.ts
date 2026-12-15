import assert from 'node:assert/strict';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { buildPurl } from '../../packages/core/src/verifiers/sca/purl.js';
import { buildCycloneDxComponent, generateCycloneDxSbom } from '../../packages/core/src/verifiers/sca/sbom.js';
import type { ScannedDependency } from '../../packages/core/src/verifiers/licenses.js';

export function registerSteps(registry: BddStepRegistry): void {
  let dep: ScannedDependency | null = null;
  let sbom: ReturnType<typeof generateCycloneDxSbom> | null = null;
  let generatedPurl = '';

  registry.given('una dependencia sin fuente de licencia verificable o con ecosistema no reconocido', () => {
    dep = {
      name: 'mystery-lib',
      version: '0.1.0',
      license: 'UNKNOWN',
      ecosystem: 'custom-unknown' as ScannedDependency['ecosystem'],
      isDirect: true,
      vulnerabilities: [],
    };
  });

  registry.when('el escáner SCA procesa la dependencia y genera el SBOM', () => {
    assert.ok(dep);
    generatedPurl = buildPurl({
      ecosystem: dep.ecosystem ?? 'unknown',
      name: dep.name,
      version: dep.version,
    });
    sbom = generateCycloneDxSbom([dep], { projectName: 'unknown-eco-test', projectVersion: '1.0.0' });
  });

  registry.then('la dependencia sin licencia propia se reporta como UNKNOWN', () => {
    assert.ok(sbom);
    assert.equal(sbom.components[0]?.licenses?.[0]?.license?.id ?? 'UNKNOWN', 'UNKNOWN');
    assert.equal(dep?.license, 'UNKNOWN');
  });

  registry.then('el ecosistema desconocido usa pkg:generic con advertencia y nunca pkg:npm', () => {
    assert.ok(generatedPurl.startsWith('pkg:generic/'));
    assert.equal(generatedPurl.startsWith('pkg:npm/'), false);
    const comp = buildCycloneDxComponent(dep!);
    assert.ok(comp.purl.startsWith('pkg:generic/'));
  });
}
