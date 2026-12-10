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

export function registerSteps(registry: BddStepRegistry): void {
  let emptyDir = '';
  let uiDir = '';
  let detectedLang: string | null = 'ts';
  let gateResult: QualityGateResult | null = null;

  const cleanup = () => {
    if (emptyDir && fs.existsSync(emptyDir)) {
      fs.rmSync(emptyDir, { recursive: true, force: true });
      emptyDir = '';
    }
    if (uiDir && fs.existsSync(uiDir)) {
      fs.rmSync(uiDir, { recursive: true, force: true });
      uiDir = '';
    }
  };

  registry.given(
    'an empty repository without manifests or Phase 0 stack config, or a stub Web E2E test without driver signatures',
    () => {
      cleanup();
      emptyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-068-empty-'));
      uiDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-068-stub-'));
      fs.mkdirSync(path.join(uiDir, 'src'), { recursive: true });
      fs.mkdirSync(path.join(uiDir, 'tests', 'e2e'), { recursive: true });
      fs.writeFileSync(path.join(uiDir, 'src', 'ProfilePage.tsx'), 'export function ProfilePage() { return "<div/>"; }\n', 'utf-8');
      fs.writeFileSync(
        path.join(uiDir, 'tests', 'e2e', 'profile.e2e.spec.ts'),
        'export const ref = "ProfilePage";\n',
        'utf-8'
      );
    }
  );

  registry.when('detectDefaultScaffoldLanguage or verifyQualityGate executes', () => {
    detectedLang = detectDefaultScaffoldLanguage(emptyDir);
    gateResult = verifyQualityGate({
      rootDir: uiDir,
      enforceMode: 'STRICT',
      requireCoverageReport: false,
      requireFunctionUnitTests: false,
    });
  });

  registry.then('detectDefaultScaffoldLanguage returns null without generating spurious .steps.ts files', () => {
    assert.equal(detectedLang, null);
  });

  registry.then('verifyQualityGate rejects the stub Web E2E test in untestedUiComponents', () => {
    try {
      assert.ok(gateResult);
      assert.ok(gateResult.untestedUiComponents.some((u) => u.componentName === 'ProfilePage'));
    } finally {
      cleanup();
    }
  });
}
