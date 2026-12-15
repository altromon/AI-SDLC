import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { detectProjectStacks } from '../../packages/core/src/init/coding-rules-templates.js';
import {
  normalizeScaffoldLanguage,
  POLYGLOT_EXCLUDED_DIR_SET,
} from '../../packages/core/src/verifiers/polyglot-registry.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let normalizedUnknown: string | null = 'invalid';
  let detectedStacks: string[] = [];

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'un identificador de lenguaje no soportado o archivos ubicados dentro de directorios excluidos como target, build o .venv',
    () => {
      cleanup();
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-072-f1-'));
      for (const dir of ['target', 'build', '.venv']) {
        fs.mkdirSync(path.join(tmpDir, dir), { recursive: true });
        fs.writeFileSync(path.join(tmpDir, dir, 'Cargo.toml'), '[package]\nname="ignored"\n', 'utf-8');
        fs.writeFileSync(path.join(tmpDir, dir, 'pom.xml'), '<project/>', 'utf-8');
      }
    }
  );

  registry.when('se invoca normalizeScaffoldLanguage o el descubrimiento de stacks y pruebas', () => {
    normalizedUnknown = normalizeScaffoldLanguage('brainfuck');
    detectedStacks = detectProjectStacks(tmpDir);
  });

  registry.then(
    'el lenguaje desconocido es rechazado de forma explícita y los archivos en directorios excluidos son ignorados',
    () => {
      try {
        assert.equal(normalizedUnknown, null);
        assert.ok(POLYGLOT_EXCLUDED_DIR_SET.has('target'));
        assert.ok(POLYGLOT_EXCLUDED_DIR_SET.has('build'));
        assert.ok(POLYGLOT_EXCLUDED_DIR_SET.has('.venv'));
        assert.deepEqual(detectedStacks, []);
      } finally {
        cleanup();
      }
    }
  );
}
