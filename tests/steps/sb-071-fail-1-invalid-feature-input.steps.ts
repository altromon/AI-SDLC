import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { scaffoldGherkinSteps } from '../../packages/core/src/verifiers/gherkin-scaffold.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let missingRes: ReturnType<typeof scaffoldGherkinSteps> | null = null;
  let emptyRes: ReturnType<typeof scaffoldGherkinSteps> | null = null;
  let errorThrown = false;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('un archivo .feature inexistente o sin escenarios válidos', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-071-f1-'));
    fs.mkdirSync(path.join(tmpDir, 'tests', 'features'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'tests', 'features', 'empty.feature'), '# no scenarios here\n', 'utf-8');
  });

  registry.when('se invoca aisdlc gherkin scaffold para cs, go o rs', () => {
    try {
      missingRes = scaffoldGherkinSteps({
        rootDir: tmpDir,
        featurePath: 'tests/features/does-not-exist.feature',
        languages: ['cs', 'go', 'rs'],
        write: true,
      });
    } catch {
      errorThrown = true;
    }
    emptyRes = scaffoldGherkinSteps({
      rootDir: tmpDir,
      featurePath: 'tests/features/empty.feature',
      languages: ['cs', 'go', 'rs'],
      write: true,
    });
  });

  registry.then('el generador falla o rechaza la entrada sin escribir archivos de pasos corruptos', () => {
    try {
      assert.ok(errorThrown || (missingRes && !missingRes.success));
      assert.equal(emptyRes?.success ?? false, false);
      assert.equal(fs.existsSync(path.join(tmpDir, 'tests', 'steps')), false);
    } finally {
      cleanup();
    }
  });
}
