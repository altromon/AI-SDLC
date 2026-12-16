import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyQualityGate,
  type QualityGateResult,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let gateResult: QualityGateResult | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('un repositorio con componentes UI en Web, Desktop, Console o Mobile', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-063-nom-'));
    fs.mkdirSync(path.join(tmpDir, 'src', 'components'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests', 'e2e'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'components', 'LoginForm.tsx'),
      'export function LoginForm() { return "<form/>"; }\n',
      'utf-8'
    );
  });

  registry.given(
    'pruebas UI/E2E que referencian cada componente y usan una firma real del driver de su modalidad',
    () => {
      fs.writeFileSync(
        path.join(tmpDir, 'tests', 'e2e', 'login-form.e2e.spec.ts'),
        `import { test, expect } from '@playwright/test';
test('LoginForm renders', async ({ page }) => {
  await page.goto('http://localhost:3000/login');
  await page.getByRole('button').click();
  await expect(page.getByRole('button')).toBeVisible();
});
`,
        'utf-8'
      );
    }
  );

  registry.when('se ejecuta verifyQualityGate en modo STRICT con política por defecto en memoria', () => {
    gateResult = verifyQualityGate({
      rootDir: tmpDir,
      enforceMode: 'STRICT',
      requireCoverageReport: false,
      requireFunctionUnitTests: false,
    });
  });

  registry.then(
    'require_ui_component_tests es true por defecto aunque falte test_enforcement en quality-policy.yaml',
    () => {
      assert.equal(gateResult?.policy.require_ui_component_tests, true);
    }
  );

  registry.then('untestedUiComponents resulta vacío y el Quality Gate aprueba', () => {
    try {
      assert.ok(gateResult);
      assert.deepEqual(gateResult.untestedUiComponents, []);
      assert.equal(gateResult.success, true);
    } finally {
      cleanup();
    }
  });
}
