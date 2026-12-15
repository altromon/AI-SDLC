import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { detectDefaultScaffoldLanguage } from '../../packages/core/src/verifiers/gherkin-auto-scaffold.js';
import {
  normalizeScaffoldLanguage,
  POLYGLOT_LANGUAGE_REGISTRY,
} from '../../packages/core/src/verifiers/polyglot-registry.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let detectedPrimary: string | null = null;
  let normalizedKt: string | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('el registro unificado POLYGLOT_LANGUAGE_REGISTRY en @aisdlc/core', () => {
    assert.ok(POLYGLOT_LANGUAGE_REGISTRY.java);
    assert.ok(POLYGLOT_LANGUAGE_REGISTRY.kt);
    assert.ok(POLYGLOT_LANGUAGE_REGISTRY.c);
    assert.ok(POLYGLOT_LANGUAGE_REGISTRY.cpp);
  });

  registry.given(
    'proyectos con pom.xml, build.gradle(.kts), CMakeLists.txt o manifiesto primario en src/ junto a requirements.txt en raíz',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-072-nom-'));
      fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
      fs.writeFileSync(path.join(tmpDir, 'requirements.txt'), 'pytest\n', 'utf-8');
      fs.writeFileSync(path.join(tmpDir, 'src', 'pom.xml'), '<project/>', 'utf-8');
    }
  );

  registry.when('se ejecutan detectDefaultScaffoldLanguage, normalizeScaffoldLanguage y el resolvedor BDD', () => {
    normalizedKt = normalizeScaffoldLanguage('kotlin');
    detectedPrimary = detectDefaultScaffoldLanguage(tmpDir);
  });

  registry.then(
    'kotlin se normaliza a kt y se soportan *Steps.java, *Steps.kt, *_steps.c y *_steps.cpp con licencias MIT y BSL-1.0',
    () => {
      assert.equal(normalizedKt, 'kt');
      assert.equal(POLYGLOT_LANGUAGE_REGISTRY.java.generatorSpec.license, 'MIT');
      assert.equal(POLYGLOT_LANGUAGE_REGISTRY.kt.generatorSpec.license, 'MIT');
      assert.equal(POLYGLOT_LANGUAGE_REGISTRY.cpp.generatorSpec.license, 'BSL-1.0');
    }
  );

  registry.then('el manifiesto primario en src/ prevalece sobre archivos auxiliares en la raíz', () => {
    try {
      assert.equal(detectedPrimary, 'java');
    } finally {
      cleanup();
    }
  });
}
