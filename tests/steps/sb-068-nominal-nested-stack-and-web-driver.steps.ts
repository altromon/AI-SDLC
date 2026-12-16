import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyQualityGate,
  type QualityGateResult,
} from '../../packages/core/src/index.js';
import { detectDefaultScaffoldLanguage } from '../../packages/core/src/verifiers/gherkin-auto-scaffold.js';
import { MODALITY_DRIVER_SIGNATURES } from '../../packages/core/src/verifiers/test-discovery.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let detectedLang: string | null = null;
  let gateResult: QualityGateResult | null = null;

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('a repository with a nested manifest under src/ or Phase 0 config and no root package.json', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-068-nom-'));
    fs.mkdirSync(path.join(tmpDir, 'src', 'app'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'tests', 'e2e'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'src', 'app', 'pyproject.toml'), '[project]\nname = "demo"\n', 'utf-8');
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'app', 'LoginView.tsx'),
      'export function LoginView() { return "<form/>"; }\n',
      'utf-8'
    );
  });

  registry.given('a web UI component tested with its native-language Playwright API', () => {
    fs.writeFileSync(
      path.join(tmpDir, 'tests', 'e2e', 'test_login_view_e2e.py'),
      `from playwright.sync_api import sync_playwright
def test_login_view(page):
    # LoginView
    page.goto("http://localhost:8000")
    page.locator("form").click()
    assert page.locator("form").is_visible()
    LoginView = True
`,
      'utf-8'
    );
  });

  registry.when('detectDefaultScaffoldLanguage and verifyQualityGate execute', () => {
    detectedLang = detectDefaultScaffoldLanguage(tmpDir);
    gateResult = verifyQualityGate({
      rootDir: tmpDir,
      enforceMode: 'STRICT',
      requireCoverageReport: false,
      requireFunctionUnitTests: false,
    });
  });

  registry.then('detectDefaultScaffoldLanguage returns the native stack language without falling back to ts', () => {
    assert.equal(detectedLang, 'py');
    assert.notEqual(detectedLang, 'ts');
  });

  registry.then('MODALITY_DRIVER_SIGNATURES.web accepts the native Playwright test and untestedUiComponents is empty', () => {
    try {
      const pyTest = fs.readFileSync(path.join(tmpDir, 'tests', 'e2e', 'test_login_view_e2e.py'), 'utf-8');
      assert.equal(MODALITY_DRIVER_SIGNATURES.web.test(pyTest), true);
      assert.deepEqual(gateResult?.untestedUiComponents, []);
    } finally {
      cleanup();
    }
  });
}
