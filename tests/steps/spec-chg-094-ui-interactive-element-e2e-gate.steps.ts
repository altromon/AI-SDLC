/**
 * Executable BDD Step Definitions for CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE
 * Cites: SPEC-CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE, FR-063-UI-E2E-MODALITY-GATE-001, UC-063-UI-E2E-MODALITY-GATE, CMP-063-UI-E2E-MODALITY-GATE
 * Tags: @CHG-094-UI-INTERACTIVE-ELEMENT-E2E-GATE @functional @security @automated
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  auditUiComponents,
  createDefaultQualityPolicy,
  extractInteractiveUiElements,
  hasInteractiveDriverAction,
  verifyQualityGate,
} from '../../packages/core/src/index.js';
import type { InteractiveUiElementSummary, QualityGateResult, UntestedUiComponentItem } from '../../packages/core/src/index.js';

function createTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-bdd-chg094-'));
}

function writeFile(rootDir: string, relPath: string, content: string): void {
  const fullPath = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf-8');
}

function writeStrictPolicy(rootDir: string): void {
  writeFile(
    rootDir,
    'quality-policy.yaml',
    [
      'version: "1.0"',
      'project: "CHG-094 BDD Verification"',
      'enforcement_mode: "STRICT"',
      'scope:',
      '  target_directories: ["src"]',
    ].join('\n')
  );
}

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let gateResult: QualityGateResult | null = null;
  let auditItems: UntestedUiComponentItem[] = [];
  let currentStack = '';
  let adversarialMarkup = '';
  let adversarialTest = '';
  let extractedSummary: InteractiveUiElementSummary | null = null;
  let hasActionResult = false;
  let elapsedMs = 0;

  const cleanup = (): void => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  // --- Scenario 1: @nominal ---
  registry.given(
    'a UI component containing interactive elements with multi-attribute testable identifiers',
    () => {
      cleanup();
      tmpDir = createTempDir();
      writeStrictPolicy(tmpDir);
      writeFile(
        tmpDir,
        'src/components/CheckoutPanel.tsx',
        [
          'export function CheckoutPanel() {',
          '  return (',
          '    <form data-testid="checkout-form" id="form-checkout">',
          '      <input data-testid="email-input" id="email" name="customerEmail" aria-label="Email" />',
          '      <button data-testid="submit-order" id="btn-submit" aria-label="Submit Order">Pay</button>',
          '    </form>',
          '  );',
          '}',
        ].join('\n')
      );
    }
  );

  registry.given(
    'a matching UI/E2E test for its modality exercising real interactive driver actions and referencing at least one alias per element group',
    () => {
      writeFile(
        tmpDir,
        'tests/e2e/checkout-panel.e2e.ts',
        [
          "import { test } from '@playwright/test';",
          "test('CheckoutPanel full E2E', async ({ page }) => {",
          "  await page.goto('http://localhost:3000/checkout');",
          "  await page.getByTestId('checkout-form').isVisible();",
          "  await page.getByTestId('email-input').fill('buyer@example.com');",
          "  await page.getByTestId('submit-order').click();",
          '});',
        ].join('\n')
      );
    }
  );

  registry.when('verifyQualityGate executes with verify_ui_interactive_elements enabled', () => {
    try {
      gateResult = verifyQualityGate({
        rootDir: tmpDir,
        requireCoverageReport: false,
        verifyUiInteractiveElements: true,
      });
    } finally {
      cleanup();
    }
  });

  registry.then('the component passes auditUiComponents with zero untestedUiComponents', () => {
    assert.ok(gateResult, 'verifyQualityGate result must be defined');
    assert.strictEqual(gateResult.policy.verify_ui_interactive_elements, true);
    assert.deepStrictEqual(gateResult.untestedUiComponents, []);
    assert.strictEqual(gateResult.success, true);
  });

  // --- Scenario 2: @boundary ---
  registry.given(
    /^a UI component of stack "([^"]+)" containing "([^"]+)" interactive elements$/,
    (stack: string) => {
      cleanup();
      tmpDir = createTempDir();
      writeStrictPolicy(tmpDir);
      currentStack = stack;

      if (stack === 'display-only-html') {
        writeFile(
          tmpDir,
          'src/components/StaticBanner.tsx',
          'export function StaticBanner() { return <section><table><tr><td>Info</td></tr></table></section>; }\n'
        );
      } else if (stack === 'blazor-bootstrap') {
        writeFile(
          tmpDir,
          'src/Pages/OrdersPage.razor',
          '<BootstrapInput data-testid="customer-input" />\n<button data-testid="save-btn">Save</button>\n'
        );
      } else if (stack === 'xaml-desktop') {
        writeFile(
          tmpDir,
          'src/windows/OrderDialog.xaml',
          '<Window><TextBox x:Name="CustomerBox" /><Button AutomationProperties.AutomationId="ConfirmBtn" /></Window>\n'
        );
      } else if (stack === 'react-tsx-arrow') {
        writeFile(
          tmpDir,
          'src/components/ArrowAction.tsx',
          'export function ArrowAction() { return <button onClick={() => submit()} data-testid="submit-order">Go</button>; }\n'
        );
      }
    }
  );

  registry.when(
    /^auditUiComponents evaluates the component against a "([^"]+)" UI\/E2E test$/,
    (testKind: string) => {
      if (currentStack === 'display-only-html' && testKind === 'smoke-goto') {
        writeFile(
          tmpDir,
          'tests/e2e/static-banner.e2e.ts',
          "import { test } from '@playwright/test'; test('StaticBanner', async ({ page }) => { await page.goto('http://localhost:3000'); });\n"
        );
      } else if (currentStack === 'blazor-bootstrap') {
        writeFile(
          tmpDir,
          'tests/e2e/OrdersPageTests.cs',
          'using Microsoft.Playwright; [Trait("Component", "OrdersPage")] public class OrdersPageTests { async Task Run() { await Page.GotoAsync("http://localhost:5000"); await Page.GetByTestId("customer-input").FillAsync("Acme"); await Page.GetByTestId("save-btn").ClickAsync(); } }\n'
        );
      } else if (currentStack === 'xaml-desktop') {
        writeFile(
          tmpDir,
          'tests/desktop/OrderDialogFlaUITests.cs',
          'using FlaUI.UIA3; public class OrderDialogFlaUITests { void Run() { Application.Launch("app.exe"); var x = "OrderDialog"; CustomerBox.Enter("A"); ConfirmBtn.Click(); } }\n'
        );
      } else if (currentStack === 'react-tsx-arrow') {
        writeFile(
          tmpDir,
          'tests/e2e/arrow-action.e2e.ts',
          "import { test } from '@playwright/test'; test('ArrowAction', async ({ page }) => { await page.getByTestId('submit-order').click(); });\n"
        );
      }

      try {
        const policy = { ...createDefaultQualityPolicy(), target_directories: ['src'] };
        auditItems = auditUiComponents(tmpDir, policy);
      } finally {
        cleanup();
      }
    }
  );

  registry.then(/^the Quality Gate reports status "([^"]+)"$/, (expected: string) => {
    if (expected === 'accepted') {
      assert.deepStrictEqual(auditItems, []);
    } else {
      assert.ok(auditItems.length > 0, 'Expected at least one untested UI component');
    }
  });

  // --- Scenario 3: @invalid ---
  registry.given('a UI component with interactive controls and explicit identifiers', () => {
    cleanup();
    tmpDir = createTempDir();
    writeStrictPolicy(tmpDir);
    writeFile(
      tmpDir,
      'src/components/SignupForm.tsx',
      [
        'export function SignupForm() {',
        '  return (',
        '    <form data-testid="signup-form">',
        '      <input data-testid="email" />',
        '      <input data-testid="email-confirm" />',
        '      <button data-testid="submit-btn">Register</button>',
        '    </form>',
        '  );',
        '}',
      ].join('\n')
    );
  });

  registry.when(
    /^auditUiComponents evaluates a defective test of kind "([^"]+)"$/,
    (defectKind: string) => {
      const testBodies: Record<string, string> = {
        'smoke-only-goto':
          "import { test } from '@playwright/test'; test('SignupForm', async ({ page }) => { await page.goto('http://localhost:3000/signup'); });",
        'string-literal-spoof':
          "import { test } from '@playwright/test'; test('SignupForm .click(x) signup-form email email-confirm submit-btn', async ({ page }) => { await page.goto('http://localhost:3000/signup'); });",
        'commented-out-click':
          "import { test } from '@playwright/test'; test('SignupForm', async ({ page }) => { await page.goto('http://localhost:3000/signup'); /* page.getByTestId('submit-btn').click(); */ });",
        'missing-element-testid':
          "import { test } from '@playwright/test'; test('SignupForm', async ({ page }) => { await page.getByTestId('signup-form').isVisible(); await page.getByTestId('email').fill('a@b.com'); await page.getByTestId('email-confirm').fill('a@b.com'); });",
        'substring-id-collision':
          "import { test } from '@playwright/test'; test('SignupForm', async ({ page }) => { await page.getByTestId('signup-form').isVisible(); await page.getByTestId('email-confirm').fill('a@b.com'); await page.getByTestId('submit-btn').click(); });",
      };

      writeFile(tmpDir, 'tests/e2e/signup-form.e2e.ts', testBodies[defectKind] ?? '');
      try {
        const policy = { ...createDefaultQualityPolicy(), target_directories: ['src'] };
        auditItems = auditUiComponents(tmpDir, policy);
      } finally {
        cleanup();
      }
    }
  );

  registry.then(
    /^the Quality Gate blocks the component and reports "([^"]+)"$/,
    (diagnosticField: string) => {
      assert.strictEqual(auditItems.length, 1, 'Expected defective UI component to be blocked');
      const item = auditItems[0];
      if (diagnosticField === 'missingInteractiveActions') {
        assert.strictEqual(item.missingInteractiveActions, true);
      } else if (diagnosticField === 'untestedElements') {
        assert.ok(
          Array.isArray(item.untestedElements) && item.untestedElements.length > 0,
          'Expected non-empty untestedElements diagnostic'
        );
      }
    }
  );

  // --- Scenario 4: @security @mitigation ---
  registry.given(
    'an adversarial UI component or E2E test containing commented-out clicks, string-spoofed ".click()" literals, JSX arrow attributes, generic types like Array<Button>, mid-string Razor "@item.Id" interpolation, or malformed unclosed tags',
    () => {
      adversarialMarkup = [
        'const items: Array<Button> = [];',
        '{/* <button data-testid="commented-btn">Hidden</button> */}',
        '<button onClick={() => submit()} data-testid="submit-order">Submit</button>',
        '<button data-testid="delete-row-@item.Id">Delete</button>',
        '<button data-testid="unclosed" '.repeat(500),
      ].join('\n');
      adversarialTest = [
        '// await page.click("#fake");',
        'const spoof = ".click() .ClickAsync()";',
        "await page.goto('http://localhost:3000');",
      ].join('\n');
    }
  );

  registry.when(
    'extractInteractiveUiElements and hasInteractiveDriverAction analyze the payload offline',
    () => {
      const start = performance.now();
      extractedSummary = extractInteractiveUiElements(adversarialMarkup);
      hasActionResult = hasInteractiveDriverAction(adversarialTest, 'web');
      elapsedMs = performance.now() - start;
    }
  );

  registry.then(
    'spoofed or commented interactive actions are rejected, dynamic or non-UI generic tokens are ignored, and parsing completes in linear time without executing untrusted code',
    () => {
      assert.strictEqual(hasActionResult, false);
      assert.ok(extractedSummary, 'extractInteractiveUiElements summary must be defined');
      assert.deepStrictEqual(extractedSummary.elementIds, ['submit-order']);
      assert.ok(elapsedMs < 250, `Expected linear-time parsing (<250ms), took ${elapsedMs}ms`);
    }
  );
}
