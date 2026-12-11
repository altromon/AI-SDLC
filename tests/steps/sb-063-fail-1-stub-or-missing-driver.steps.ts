import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyQualityGate,
  type QualityGateResult,
} from '../../packages/core/src/index.js';
import { isUiComponentTested } from '../../packages/core/src/verifiers/quality-gate.js';
import { stripTestComments } from '../../packages/core/src/verifiers/test-discovery.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let stubTestContent = '';
  let gateResult: QualityGateResult | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('un componente UI detectado en src/ bajo alguna de las cuatro modalidades', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-063-fail-'));
    fs.mkdirSync(path.join(tmpDir, 'src', 'components'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests', 'e2e'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'components', 'CheckoutPanel.tsx'),
      'export function CheckoutPanel() { return "<div/>"; }\n',
      'utf-8'
    );
  });

  registry.given(
    'una prueba stub que solo menciona el componente en comentarios o ruta o carece de firma de driver de su modalidad',
    () => {
      stubTestContent = `// CheckoutPanel is tested here
export function dummy() { return true; }
`;
      fs.writeFileSync(path.join(tmpDir, 'tests', 'e2e', 'checkout-panel.e2e.spec.ts'), stubTestContent, 'utf-8');
    }
  );

  registry.when('se ejecuta verifyQualityGate en modo STRICT', () => {
    gateResult = verifyQualityGate({
      rootDir: tmpDir,
      enforceMode: 'STRICT',
      requireCoverageReport: false,
      requireFunctionUnitTests: false,
    });
  });

  registry.then('isUiComponentTested retorna false tras stripTestComments', () => {
    const stripped = stripTestComments(stubTestContent);
    assert.equal(stripped.includes('CheckoutPanel'), false);
    const tested = isUiComponentTested(
      'CheckoutPanel',
      [{ relPath: 'tests/e2e/checkout-panel.e2e.spec.ts', content: stubTestContent }],
      'web',
      true
    );
    assert.equal(tested, false);
  });

  registry.then('el componente se reporta en untestedUiComponents y el Quality Gate falla', () => {
    try {
      assert.ok(gateResult);
      assert.ok(gateResult.untestedUiComponents.some((u) => u.componentName === 'CheckoutPanel'));
      assert.equal(gateResult.success, false);
    } finally {
      cleanup();
    }
  });
}
