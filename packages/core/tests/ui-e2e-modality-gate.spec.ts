/**
 * RED Phase Unit & Contract Tests — Deterministic Polyglot UI and E2E Modality Test Gate
 * Traceability: FR-063-UI-E2E-MODALITY-GATE-001, UC-063-UI-E2E-MODALITY-GATE, CMP-063-UI-E2E-MODALITY-GATE
 * Tasks: TSK-063-001, TSK-094-001
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import {
  auditSingleUiComponent,
  auditUiComponents,
  buildCoverageEvaluationResult,
  createDefaultQualityPolicy,
  evaluateUiComponentCoverage,
  extractUiComponentName,
  findMatchingUiTests,
  isUiComponentTested,
  toUntestedUiComponentItem,
  verifyQualityGate,
} from '../src/verifiers/quality-gate.js';
import {
  INTERACTIVE_DRIVER_ACTIONS,
  detectUiComponentModality,
  extractInteractiveUiElements,
  extractOpeningTags,
  extractTestableElementGroup,
  hasInteractiveDriverAction,
  hasModalityDriverSignature,
  inferFallbackUiModality,
  isDynamicAttributeValue,
  isInteractiveOpeningTag,
  isInvalidTagToken,
  isUiComponentFile,
  isUiTestFile,
  matchesElementIdentifier,
  readOpeningTagEnd,
  stripTestComments,
  stripTestCommentsAndStrings,
  stripUiMarkupComments,
} from '../src/verifiers/test-discovery.js';

function createTempWorkspace(prefix: string): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeWorkspaceFile(rootDir: string, relPath: string, content: string): void {
  const fullPath = path.join(rootDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf-8');
}

describe('FR-063-UI-E2E-MODALITY-GATE-001 / CMP-063-UI-E2E-MODALITY-GATE: Deterministic Polyglot UI & E2E Modality Gate', () => {
  describe('Default Policy Activation (UC-063-UI-E2E-MODALITY-GATE)', () => {
    it('enables require_ui_component_tests by default in createDefaultQualityPolicy()', () => {
      const policy = createDefaultQualityPolicy();
      expect(policy.require_ui_component_tests).toBe(true);
    });

    it('enforces UI component tests in STRICT mode when quality-policy.yaml omits test_enforcement', () => {
      const tmpDir = createTempWorkspace('ai-sdlc-chg063-default-');
      try {
        writeWorkspaceFile(
          tmpDir,
          'quality-policy.yaml',
          [
            'version: "1.0"',
            'project: "Default UI Policy App"',
            'enforcement_mode: "STRICT"',
            'scope:',
            '  target_directories: ["src"]',
          ].join('\n')
        );
        writeWorkspaceFile(
          tmpDir,
          'src/components/CheckoutPanel.tsx',
          'export function CheckoutPanel() { return null; }\n'
        );

        const blocked = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
        expect(blocked.policy.require_ui_component_tests).toBe(true);
        expect(blocked.success).toBe(false);
        expect(blocked.untestedUiComponents).toEqual([
          { file: 'src/components/CheckoutPanel.tsx', componentName: 'CheckoutPanel' },
        ]);

        writeWorkspaceFile(
          tmpDir,
          'tests/e2e/checkout-panel.e2e.ts',
          [
            "import { test, expect } from '@playwright/test';",
            "test('CheckoutPanel nominal', async ({ page }) => {",
            "  await page.goto('http://localhost:3000/checkout');",
            "  await expect(page.getByTestId('CheckoutPanel')).toBeVisible();",
            '});',
          ].join('\n')
        );

        const passed = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
        expect(passed.policy.require_ui_component_tests).toBe(true);
        expect(passed.untestedUiComponents).toEqual([]);
        expect(passed.success).toBe(true);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });

  describe('4-Modality UI Component Discovery (isUiComponentFile)', () => {
    it('discovers Web UI components across React, Vue, Svelte, Angular, Blazor, and Razor', () => {
      const webComponents = [
        'src/components/CheckoutPanel.tsx',
        'src/components/SubmitButton.jsx',
        'src/pages/LoginView.vue',
        'src/views/NavBar.svelte',
        'src/app/header.component.ts',
        'src/Pages/Orders.razor',
        'src/Views/Home.cshtml',
      ];
      for (const file of webComponents) {
        expect(isUiComponentFile(file), `expected web component: ${file}`).toBe(true);
      }
    });

    it('discovers Desktop UI components across WPF, WinForms, Avalonia, and XAML code-behind', () => {
      const desktopComponents = [
        'src/windows/MainWindow.cs',
        'src/windows/MainWindow.xaml',
        'src/views/MainWindow.axaml',
        'src/views/OrderEditor.xaml.cs',
        'src/views/OrderEditor.axaml.cs',
        'src/windows/SettingsDialog.cs',
      ];
      for (const file of desktopComponents) {
        expect(isUiComponentFile(file), `expected desktop component: ${file}`).toBe(true);
      }
    });

    it('discovers Console CLI/TUI components while excluding non-component auxiliary files', () => {
      const consoleComponents = [
        'src/cli/run.ts',
        'src/commands/deploy.ts',
        'src/console/menu.ts',
        'src/tui/dashboard.ts',
        'src/DoctorCommand.ts',
        'src/SyncCli.cs',
      ];
      for (const file of consoleComponents) {
        expect(isUiComponentFile(file), `expected console component: ${file}`).toBe(true);
      }

      const auxiliaryFiles = [
        'src/tui/app.ts',
        'src/cli/cli.ts',
        'src/cli/index.ts',
        'src/components/types.ts',
      ];
      for (const file of auxiliaryFiles) {
        expect(isUiComponentFile(file), `expected non-component auxiliary excluded: ${file}`).toBe(false);
      }
    });

    it('discovers Mobile UI components across Android Kotlin, iOS Swift, and Flutter Dart', () => {
      const mobileComponents = [
        'src/screens/ProfileScreen.kt',
        'src/views/LoginView.swift',
        'src/pages/SettingsPage.dart',
        'src/widgets/UserAvatarWidget.dart',
      ];
      for (const file of mobileComponents) {
        expect(isUiComponentFile(file), `expected mobile component: ${file}`).toBe(true);
      }
    });
  });

  describe('2-Tier Modality Precedence (detectUiComponentModality & extractUiComponentName)', () => {
    it('gives Tier 1 unambiguous extensions/suffixes precedence over Tier 2 directory globs (ADV-CHG-063-002 PoCs)', () => {
      expect(detectUiComponentModality('src/dialogs/ConfirmDialog.tsx')).toBe('web');
      expect(detectUiComponentModality('src/screens/LoginScreen.tsx')).toBe('web');
      expect(detectUiComponentModality('src/commands/CommandPalette.tsx')).toBe('web');
      expect(detectUiComponentModality('packages/cli/src/components/ReportView.tsx')).toBe('web');
      expect(detectUiComponentModality('src/views/OrderEditor.xaml.cs')).toBe('desktop');
      expect(detectUiComponentModality('src/views/OrderEditor.axaml.cs')).toBe('desktop');
      expect(detectUiComponentModality('src/widgets/UserAvatar.dart')).toBe('mobile');
      expect(detectUiComponentModality('src/views/LoginView.swift')).toBe('mobile');
      expect(detectUiComponentModality('src/components/DoctorCommand.ts')).toBe('console');
    });

    it('resolves Tier 2 directory globs for generic extensions and returns null for non-UI files', () => {
      expect(detectUiComponentModality('src/tui/app.ts')).toBe('console');
      expect(detectUiComponentModality('src/cli/run.ts')).toBe('console');
      expect(detectUiComponentModality('src/commands/deploy.ts')).toBe('console');
      expect(detectUiComponentModality('src/console/menu.ts')).toBe('console');
      expect(detectUiComponentModality('src/windows/CustomHost.py')).toBe('desktop');
      expect(detectUiComponentModality('src/dialogs/ConfirmPrompt.py')).toBe('desktop');
      expect(detectUiComponentModality('src/screens/OnboardingFlow.ts')).toBe('mobile');
      expect(detectUiComponentModality('src/components/DatePicker.ts')).toBe('web');
      expect(detectUiComponentModality('src/domain/calculator.ts')).toBeNull();
    });

    it('normalizes composite and polyglot extensions in extractUiComponentName()', () => {
      expect(extractUiComponentName('src/views/OrderEditor.xaml.cs')).toBe('OrderEditor');
      expect(extractUiComponentName('src/views/OrderEditor.axaml.cs')).toBe('OrderEditor');
      expect(extractUiComponentName('src/app/header.component.ts')).toBe('header');
      expect(extractUiComponentName('src/Pages/Orders.razor')).toBe('Orders');
      expect(extractUiComponentName('src/Views/Home.cshtml')).toBe('Home');
      expect(extractUiComponentName('src/windows/MainWindow.xaml')).toBe('MainWindow');
      expect(extractUiComponentName('src/screens/ProfileScreen.dart')).toBe('ProfileScreen');
    });
  });

  describe('Monorepo-Compatible UI/E2E Test File Discovery (isUiTestFile)', () => {
    it('recognizes monorepo and 4-modality UI/E2E test file paths', () => {
      const uiTestPaths = [
        'packages/cli/tests/check.spec.ts',
        'tests/cli/doctor.cli.spec.ts',
        'tests/console/menu-cli.test.ts',
        'tests/desktop/MainWindowFlaUITests.cs',
        'tests/e2e/login.e2e.ts',
        'packages/web/tests/e2e/checkout.e2e.ts',
        'tests/mobile/HomeScreenWidgetTest.dart',
      ];
      for (const testPath of uiTestPaths) {
        expect(isUiTestFile(testPath), `expected UI test file: ${testPath}`).toBe(true);
      }
      expect(isUiTestFile('tests/unit/calculator.spec.ts')).toBe(false);
    });
  });

  describe('Comment Stripping (stripTestComments)', () => {
    it('strips block, HTML, line, and hash comments while preserving http:// and https:// URLs', () => {
      const input = [
        '/* block comment with @playwright/test and LoginView */',
        '<!-- html comment with FlaUI -->',
        '// line comment mentioning MainWindow',
        '# python comment mentioning CliRunner',
        "await page.goto('http://localhost:3000/login');",
        "await page.goto('https://example.com/checkout'); // trailing comment",
      ].join('\n');

      const cleaned = stripTestComments(input);
      expect(cleaned).not.toContain('block comment');
      expect(cleaned).not.toContain('html comment');
      expect(cleaned).not.toContain('line comment');
      expect(cleaned).not.toContain('python comment');
      expect(cleaned).not.toContain('trailing comment');
      expect(cleaned).toContain("http://localhost:3000/login");
      expect(cleaned).toContain("https://example.com/checkout");
    });

    it('handles large newline payloads in linear time without ReDoS (ADV-CHG-063-C2-001)', () => {
      const start = performance.now();
      const cleaned = stripTestComments('\n'.repeat(20000));
      const elapsedMs = performance.now() - start;
      expect(cleaned.length).toBe(20000);
      expect(elapsedMs).toBeLessThan(100);
    });

    it('strips inline # comments while preserving quoted CSS selectors like "#submit" (ADV-CHG-063-C2-002)', () => {
      const playwrightSnippet = "await page.locator('#submit').click();  # inline comment with CliRunner";
      const cleaned = stripTestComments(playwrightSnippet);
      expect(cleaned).toContain("'#submit'");
      expect(cleaned).not.toContain('CliRunner');

      expect(
        isUiComponentTested(
          'DoctorCommand',
          [{ relPath: 'tests/cli/test_cli_doctor.py', content: 'assert True  # CliRunner DoctorCommand' }],
          'console',
          true
        )
      ).toBe(false);
      expect(
        isUiComponentTested(
          'ProfileScreen',
          [{ relPath: 'tests/mobile/profile.yaml', content: 'name: stub  # appId: com.example ProfileScreen' }],
          'mobile',
          true
        )
      ).toBe(false);
    });

    it('infers fallback modality by file extension directly via inferFallbackUiModality()', () => {
      expect(inferFallbackUiModality('src/panels/OrdersPanel.cs')).toBe('desktop');
      expect(inferFallbackUiModality('src/panels/OrdersPanel.xaml')).toBe('desktop');
      expect(inferFallbackUiModality('src/tools/status.py')).toBe('console');
      expect(inferFallbackUiModality('cmd/sync/main.go')).toBe('console');
      expect(inferFallbackUiModality('src/bin/runner.rs')).toBe('console');
      expect(inferFallbackUiModality('src/ui/Home.kt')).toBe('mobile');
      expect(inferFallbackUiModality('src/ui/Home.swift')).toBe('mobile');
      expect(inferFallbackUiModality('src/ui/Home.dart')).toBe('mobile');
      expect(inferFallbackUiModality('src/ui/Widget.ts')).toBe('web');
      expect(inferFallbackUiModality('src/ui/Widget.js')).toBe('web');
    });
  });

  describe('Modality Driver Signatures (hasModalityDriverSignature)', () => {
    it('detects authentic Web E2E/DOM driver signatures and rejects stubs/comments', () => {
      expect(hasModalityDriverSignature("import { test } from '@playwright/test'; await page.goto('http://localhost:3000');", 'web')).toBe(true);
      expect(hasModalityDriverSignature("cy.visit('https://example.com/login');", 'web')).toBe(true);
      expect(hasModalityDriverSignature("render(<CheckoutPanel />); expect(screen.getByText('Pay')).toBeTruthy();", 'web')).toBe(true);
      expect(hasModalityDriverSignature('// @playwright/test page.goto', 'web')).toBe(false);
      expect(hasModalityDriverSignature("expect('CheckoutPanel').toBe('CheckoutPanel');", 'web')).toBe(false);
    });

    it('detects authentic Desktop automation signatures and rejects bare Window token or comments', () => {
      expect(hasModalityDriverSignature('using FlaUI.UIA3; var app = Application.Launch("app.exe");', 'desktop')).toBe(true);
      expect(hasModalityDriverSignature('var driver = new WindowsDriver<WindowsElement>(uri, opts);', 'desktop')).toBe(true);
      expect(hasModalityDriverSignature('using Avalonia.Headless; var btn = view.FindFirstDescendant();', 'desktop')).toBe(true);
      expect(hasModalityDriverSignature('public class MainWindowTests { var Window = "MainWindow"; }', 'desktop')).toBe(false);
      expect(hasModalityDriverSignature('/* FlaUI Application.Launch */', 'desktop')).toBe(false);
    });

    it('detects authentic Console CLI/TUI driver signatures and rejects bare console.log or comments', () => {
      expect(hasModalityDriverSignature("import { execFileSync } from 'child_process'; execFileSync('node', ['doctor']);", 'console')).toBe(true);
      expect(hasModalityDriverSignature('var app = new CommandAppTester(); // Spectre.Console.Testing', 'console')).toBe(true);
      expect(hasModalityDriverSignature('from click.testing import CliRunner\nrunner = CliRunner()', 'console')).toBe(true);
      expect(hasModalityDriverSignature("const spy = vi.spyOn(console, 'log'); runDoctorCommand();", 'console')).toBe(true);
      expect(hasModalityDriverSignature('console.log("DoctorCommand");', 'console')).toBe(false);
      expect(hasModalityDriverSignature('# CliRunner DoctorCommand', 'console')).toBe(false);
      expect(hasModalityDriverSignature("/DoctorCommand/.exec('DoctorCommand');", 'console')).toBe(false);
    });

    it('detects authentic Mobile E2E/widget driver signatures and rejects stubs/comments', () => {
      expect(hasModalityDriverSignature("testWidgets('ProfileScreen', (WidgetTester tester) async { await tester.tap(find.byKey(k)); });", 'mobile')).toBe(true);
      expect(hasModalityDriverSignature('let app = XCUIApplication(); app.launch()', 'mobile')).toBe(true);
      expect(hasModalityDriverSignature('onView(withId(R.id.profile)).check(matches(isDisplayed()))', 'mobile')).toBe(true);
      expect(hasModalityDriverSignature('appId: com.example.app\n---\n- assertVisible: "ProfileScreen"', 'mobile')).toBe(true);
      expect(hasModalityDriverSignature('await element(by.id("ProfileScreen")).tap();', 'mobile')).toBe(true);
      expect(hasModalityDriverSignature('# WidgetTester ProfileScreen', 'mobile')).toBe(false);
      expect(hasModalityDriverSignature('assert "ProfileScreen" == "ProfileScreen"', 'mobile')).toBe(false);
    });
  });

  describe('Stub & Bypass Rejection (isUiComponentTested & verifyQualityGate)', () => {
    it('rejects stub tests without driver signature, comment-only refs, filename-only matches, bare console.log, and bare Window token', () => {
      // 1. Stub mentioning component name without real driver
      expect(
        isUiComponentTested(
          'CheckoutPanel',
          [{ relPath: 'tests/e2e/checkout-panel.e2e.ts', content: 'const name = "CheckoutPanel"; expect(true).toBe(true);' }],
          'web',
          true
        )
      ).toBe(false);

      // 2. Comment-only reference (Web & Console)
      expect(
        isUiComponentTested(
          'LoginView',
          [{ relPath: 'tests/e2e/login.e2e.ts', content: '// @playwright/test LoginView\nexpect(1).toBe(1);' }],
          'web',
          true
        )
      ).toBe(false);
      expect(
        isUiComponentTested(
          'DoctorCommand',
          [{ relPath: 'tests/cli/test_cli_doctor.py', content: '# CliRunner DoctorCommand\nassert True' }],
          'console',
          true
        )
      ).toBe(false);

      // 3. Filename-only match with no component reference in body
      expect(
        isUiComponentTested(
          'CheckoutPanel',
          [{ relPath: 'tests/e2e/checkout-panel.e2e.ts', content: "import { test } from '@playwright/test'; await page.goto('http://localhost:3000');" }],
          'web',
          true
        )
      ).toBe(false);

      // 4. Bare console.log("DoctorCommand") stub
      expect(
        isUiComponentTested(
          'DoctorCommand',
          [{ relPath: 'tests/cli/doctor.cli.spec.ts', content: 'console.log("DoctorCommand"); expect(true).toBe(true);' }],
          'console',
          true
        )
      ).toBe(false);

      // 5. Bare Window token without FlaUI/desktop driver
      expect(
        isUiComponentTested(
          'MainWindow',
          [{ relPath: 'tests/desktop/MainWindowUiTest.cs', content: 'public class MainWindowTests { var w = "MainWindow"; }' }],
          'desktop',
          true
        )
      ).toBe(false);
    });

    it('passes all 4 modalities in verifyQualityGate when canonical E2E driver signatures are present', () => {
      const tmpDir = createTempWorkspace('ai-sdlc-chg063-4mod-');
      try {
        writeWorkspaceFile(
          tmpDir,
          'quality-policy.yaml',
          [
            'version: "1.0"',
            'project: "4-Modality App"',
            'enforcement_mode: "STRICT"',
            'scope:',
            '  target_directories: ["src"]',
          ].join('\n')
        );

        writeWorkspaceFile(tmpDir, 'src/pages/LoginView.vue', '<template><div>Login</div></template>\n');
        writeWorkspaceFile(tmpDir, 'src/windows/MainWindow.xaml', '<Window x:Class="MainWindow"></Window>\n');
        writeWorkspaceFile(tmpDir, 'src/commands/DoctorCommand.ts', 'export function runDoctor() { return 0; }\n');
        writeWorkspaceFile(tmpDir, 'src/screens/ProfileScreen.dart', 'class ProfileScreen {}\n');

        writeWorkspaceFile(
          tmpDir,
          'tests/e2e/login-view.e2e.ts',
          "import { test } from '@playwright/test'; test('LoginView', async ({ page }) => { await page.goto('http://localhost:3000/login'); });\n"
        );
        writeWorkspaceFile(
          tmpDir,
          'tests/desktop/MainWindowFlaUITest.cs',
          'using FlaUI.UIA3; public class MainWindowFlaUITest { public void Run() { var app = Application.Launch("app.exe"); var name = "MainWindow"; } }\n'
        );
        writeWorkspaceFile(
          tmpDir,
          'tests/cli/doctor-command.e2e.ts',
          "import { execFileSync } from 'child_process'; execFileSync('node', ['DoctorCommand']);\n"
        );
        writeWorkspaceFile(
          tmpDir,
          'tests/mobile/ProfileScreenWidgetTest.dart',
          "void main() { testWidgets('ProfileScreen', (WidgetTester tester) async { await tester.tap(find.byKey(key)); }); }\n"
        );

        const result = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
        expect(result.untestedUiComponents).toEqual([]);
        expect(result.success).toBe(true);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('infers fallback modality by extension for custom ui_component_patterns (src/panels/OrdersPanel.cs -> desktop)', () => {
      const tmpDir = createTempWorkspace('ai-sdlc-chg063-custom-');
      try {
        writeWorkspaceFile(
          tmpDir,
          'quality-policy.yaml',
          [
            'version: "1.0"',
            'project: "Custom Panels App"',
            'enforcement_mode: "STRICT"',
            'scope:',
            '  target_directories: ["src"]',
            'thresholds:',
            '  test_enforcement:',
            '    require_ui_component_tests: true',
            '    ui_component_patterns: ["**/panels/**"]',
            '    ui_test_patterns: ["tests/flaui/**"]',
          ].join('\n')
        );

        writeWorkspaceFile(tmpDir, 'src/panels/OrdersPanel.cs', 'public class OrdersPanel {}\n');
        writeWorkspaceFile(
          tmpDir,
          'tests/flaui/OrdersPanelFlaUITests.cs',
          'public class OrdersPanelFlaUITests { var x = "OrdersPanel"; }\n'
        );

        const stubBlocked = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
        expect(stubBlocked.success).toBe(false);
        expect(stubBlocked.untestedUiComponents).toEqual([
          { file: 'src/panels/OrdersPanel.cs', componentName: 'OrdersPanel' },
        ]);

        writeWorkspaceFile(
          tmpDir,
          'tests/flaui/OrdersPanelFlaUITests.cs',
          'using FlaUI.UIA3; public class OrdersPanelFlaUITests { void Run() { Application.Launch("app.exe"); var target = "OrdersPanel"; } }\n'
        );

        const passed = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
        expect(passed.success).toBe(true);
        expect(passed.untestedUiComponents).toEqual([]);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });

    it('supports opting out of driver signature checks via verify_ui_driver_signatures: false', () => {
      const tmpDir = createTempWorkspace('ai-sdlc-chg063-optout-');
      try {
        writeWorkspaceFile(
          tmpDir,
          'quality-policy.yaml',
          [
            'version: "1.0"',
            'project: "Driver Opt-Out App"',
            'enforcement_mode: "STRICT"',
            'scope:',
            '  target_directories: ["src"]',
            'thresholds:',
            '  test_enforcement:',
            '    require_ui_component_tests: true',
            '    verify_ui_driver_signatures: false',
          ].join('\n')
        );

        writeWorkspaceFile(tmpDir, 'src/windows/SettingsDialog.cs', 'public class SettingsDialog {}\n');
        writeWorkspaceFile(
          tmpDir,
          'tests/desktop/SettingsDialogUiTest.cs',
          'public class SettingsDialogUiTest { var target = "SettingsDialog"; }\n'
        );

        const result = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
        expect(result.policy.verify_ui_driver_signatures).toBe(false);
        expect(result.untestedUiComponents).toEqual([]);
        expect(result.success).toBe(true);
      } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      }
    });
  });

  describe('CHG-094: Exhaustive UI Interactive-Element E2E Coverage Gate (TSK-094-001)', () => {
    it('enables verify_ui_interactive_elements by default in createDefaultQualityPolicy()', () => {
      const policy = createDefaultQualityPolicy();
      expect(policy.verify_ui_interactive_elements).toBe(true);
    });

    describe('1:1 Unit Tests for Exported Interactive UI Helpers', () => {
      it('stripUiMarkupComments strips Razor, HTML/XML, block/JSX, and line comments while preserving URLs and linear performance', () => {
        const markup = [
          '@* <button data-testid="razor-commented">Hidden</button> *@',
          '<!-- <input id="html-commented" /> -->',
          '{/* <button data-testid="jsx-commented">Hidden</button> */}',
          '// <button data-testid="line-commented">Hidden</button>',
          '<a href="https://example.com/docs" data-testid="docs-link">Docs</a>',
          '<button data-testid="active-btn">Click</button>',
        ].join('\n');

        const cleaned = stripUiMarkupComments(markup);
        expect(cleaned).not.toContain('razor-commented');
        expect(cleaned).not.toContain('html-commented');
        expect(cleaned).not.toContain('jsx-commented');
        expect(cleaned).not.toContain('line-commented');
        expect(cleaned).toContain('https://example.com/docs');
        expect(cleaned).toContain('docs-link');
        expect(cleaned).toContain('active-btn');

        const start = performance.now();
        const longInput = `${'<!-- comment -->\n'.repeat(5000)}<button data-testid="ok">OK</button>`;
        const longCleaned = stripUiMarkupComments(longInput);
        expect(performance.now() - start).toBeLessThan(process.cwd().includes('.stryker-tmp') ? 2000 : 300);
        expect(longCleaned).toContain('ok');
      });

      it('stripTestCommentsAndStrings neutralizes quoted string literals and comments while keeping real calls and unquoted YAML keys', () => {
        const spoofedTs = [
          '// await page.click("#fake");',
          "test('should .click(x) and .ClickAsync(y)', async ({ page }) => {",
          '  const fake = ".FillAsync(\'email\')";',
          '  const template = `.selectOption("role")`;',
          '  const verbatim = @"page.PressAsync(""Enter"")";',
          "  await page.goto('http://localhost:5000/orders');",
          '});',
        ].join('\n');

        const strippedTs = stripTestCommentsAndStrings(spoofedTs);
        expect(strippedTs).not.toContain('.click(');
        expect(strippedTs).not.toContain('.ClickAsync(');
        expect(strippedTs).not.toContain('.FillAsync(');
        expect(strippedTs).not.toContain('.selectOption(');
        expect(strippedTs).not.toContain('.PressAsync(');
        expect(strippedTs).toContain('page.goto(');

        const maestroYaml = [
          'appId: com.example.app',
          '---',
          '- tapOn: "login-submit"',
          '- inputText: "alice@example.com"',
        ].join('\n');
        const strippedYaml = stripTestCommentsAndStrings(maestroYaml);
        expect(strippedYaml).toContain('tapOn:');
        expect(strippedYaml).toContain('inputText:');
      });

      it('extractOpeningTags handles JSX arrow attributes, brace depth, generics exclusion, and malformed tags linearly (ADV-CHG-094-003)', () => {
        const tsx = [
          'const items: Array<Button> = [];',
          'const opts: List<Select> = [];',
          'const map: Map<string, Modal> = new Map();',
          'export function OrderForm() {',
          '  return (',
          '    <form data-testid="order-form">',
          '      <button onClick={() => handleSubmit()} disabled={count > 0} data-testid="submit-order">Submit</button>',
          '      <table className="summary"><tbody><tr><td>Total</td></tr></tbody></table>',
          '    </form>',
          '  );',
          '}',
        ].join('\n');

        const tags = extractOpeningTags(tsx);
        expect(tags.some((t) => t.includes('data-testid="submit-order"') && t.includes('onClick={() => handleSubmit()}'))).toBe(true);
        expect(tags.some((t) => /^<Button\b/.test(t))).toBe(false);
        expect(tags.some((t) => /^<Select\b/.test(t))).toBe(false);
        expect(tags.some((t) => /^<Modal\b/.test(t))).toBe(false);
        expect(tags.some((t) => t.startsWith('</'))).toBe(false);

        const start = performance.now();
        const malformed = '<button data-testid="unclosed" '.repeat(3000);
        const malformedTags = extractOpeningTags(malformed);
        expect(performance.now() - start).toBeLessThan(process.cwd().includes('.stryker-tmp') ? 2000 : 300);
        expect(Array.isArray(malformedTags)).toBe(true);
      });

      it('isInteractiveOpeningTag enforces case-insensitive HTML, case-sensitive PascalCase controls, and interactive event bindings', () => {
        expect(isInteractiveOpeningTag('<button type="submit">')).toBe(true);
        expect(isInteractiveOpeningTag('<BUTTON id="save">')).toBe(true);
        expect(isInteractiveOpeningTag('<input name="email" />')).toBe(true);
        expect(isInteractiveOpeningTag('<select id="country">')).toBe(true);
        expect(isInteractiveOpeningTag('<textarea name="notes">')).toBe(true);
        expect(isInteractiveOpeningTag('<form id="checkout">')).toBe(true);
        expect(isInteractiveOpeningTag('<a href="/orders">')).toBe(true);
        expect(isInteractiveOpeningTag('<a name="anchor-only">')).toBe(false);

        // Case-sensitive PascalCase Blazor/BootstrapBlazor & XAML controls vs display-only HTML <table>
        expect(isInteractiveOpeningTag('<Table TItem="Order" data-testid="orders-table">')).toBe(true);
        expect(isInteractiveOpeningTag('<table class="table">')).toBe(false);
        expect(isInteractiveOpeningTag('<EditForm Model="@model" id="edit-order">')).toBe(true);
        expect(isInteractiveOpeningTag('<InputText id="customer-name" />')).toBe(true);
        expect(isInteractiveOpeningTag('<BootstrapInput id="sku-input" />')).toBe(true);
        expect(isInteractiveOpeningTag('<TextBox x:Name="UsernameBox" />')).toBe(true);
        expect(isInteractiveOpeningTag('<ComboBox AutomationProperties.AutomationId="RoleSelector" />')).toBe(true);

        // Interactive event bindings on non-interactive tags
        expect(isInteractiveOpeningTag('<div @onclick="OpenDrawer" data-testid="drawer-trigger">')).toBe(true);
        expect(isInteractiveOpeningTag('<span onClick={() => selectRow()} data-testid="row-action">')).toBe(true);
        expect(isInteractiveOpeningTag('<div class="card">')).toBe(false);
      });

      it('isDynamicAttributeValue filters Razor mid-string interpolations and JS/template expressions while keeping static IDs (ADV-CHG-094-004)', () => {
        expect(isDynamicAttributeValue('data-testid', 'delete-row-@item.Id')).toBe(true);
        expect(isDynamicAttributeValue('id', 'row-@i')).toBe(true);
        expect(isDynamicAttributeValue('data-testid', '@modelId')).toBe(true);
        expect(isDynamicAttributeValue('data-testid', '{dynamicId}')).toBe(true);
        expect(isDynamicAttributeValue('id', '${itemId}')).toBe(true);
        expect(isDynamicAttributeValue('name', '{{fieldName}}')).toBe(true);
        expect(isDynamicAttributeValue('data-testid', 'submit-order')).toBe(false);
        expect(isDynamicAttributeValue('id', 'email-confirm')).toBe(false);
        expect(isDynamicAttributeValue('x:Name', 'SaveButton')).toBe(false);
        expect(isDynamicAttributeValue('aria-label', 'Contact support@example.com')).toBe(false);
      });

      it('extractTestableElementGroup extracts deduplicated aliases in canonical precedence order (ADV-CHG-094-002)', () => {
        const multiAttrTag =
          '<input aria-label="Customer Email" name="email" id="email-input" data-testid="checkout-email" />';
        expect(extractTestableElementGroup(multiAttrTag)).toEqual({
          primaryId: 'checkout-email',
          aliases: ['checkout-email', 'email-input', 'email', 'Customer Email'],
        });

        const xamlTag =
          '<Button x:Name="SaveBtn" AutomationProperties.AutomationId="SaveOrderButton" Content="Save" />';
        expect(extractTestableElementGroup(xamlTag)).toEqual({
          primaryId: 'SaveOrderButton',
          aliases: ['SaveOrderButton', 'SaveBtn'],
        });

        const dynamicOnlyTag = '<button data-testid="delete-row-@item.Id">Delete</button>';
        expect(extractTestableElementGroup(dynamicOnlyTag)).toBeNull();

        const mixedDynamicAndStaticTag =
          '<button data-testid="delete-row-@item.Id" aria-label="Delete Order">Delete</button>';
        expect(extractTestableElementGroup(mixedDynamicAndStaticTag)).toEqual({
          primaryId: 'Delete Order',
          aliases: ['Delete Order'],
        });
      });

      it('extractInteractiveUiElements summarizes interactive count, primary IDs, and alias groups across Razor, TSX, and XAML', () => {
        const tsx = [
          'const refs: Array<Button> = [];',
          'export function CheckoutView() {',
          '  return (',
          '    <div>',
          '      {/* <button data-testid="commented-out-btn">Nope</button> */}',
          '      <table className="totals"><tr><td>$10</td></tr></table>',
          '      <button onClick={() => handleSubmit()} data-testid="submit-order" id="btn-submit">Pay</button>',
          '    </div>',
          '  );',
          '}',
        ].join('\n');

        const summary = extractInteractiveUiElements(tsx);
        expect(summary.interactiveCount).toBe(1);
        expect(summary.elementIds).toEqual(['submit-order']);
        expect(summary.elementGroups).toEqual([
          { primaryId: 'submit-order', aliases: ['submit-order', 'btn-submit'] },
        ]);
      });

      it('hasInteractiveDriverAction detects real driver actions per modality and rejects smoke-only, comments, and string spoofing (ADV-CHG-094-001)', () => {
        expect(INTERACTIVE_DRIVER_ACTIONS.web).toBeInstanceOf(RegExp);
        expect(INTERACTIVE_DRIVER_ACTIONS.desktop).toBeInstanceOf(RegExp);
        expect(INTERACTIVE_DRIVER_ACTIONS.console).toBeInstanceOf(RegExp);
        expect(INTERACTIVE_DRIVER_ACTIONS.mobile).toBeInstanceOf(RegExp);

        // Web: real actions vs smoke-only vs string spoof
        expect(hasInteractiveDriverAction('await Page.GetByTestId("save").ClickAsync();', 'web')).toBe(true);
        expect(hasInteractiveDriverAction('await page.getByTestId("email").fill("a@b.com");', 'web')).toBe(true);
        expect(hasInteractiveDriverAction('await Page.GotoAsync("http://localhost:5000/orders");', 'web')).toBe(false);
        expect(
          hasInteractiveDriverAction(
            "test('should .click(x) and .ClickAsync(y)', async ({ page }) => { await page.goto('http://localhost:5000'); });",
            'web'
          )
        ).toBe(false);

        // Desktop: FlaUI interactive actions vs Launch-only
        expect(hasInteractiveDriverAction('window.FindFirstDescendant(cf => cf.ByAutomationId("SaveBtn")).Click();', 'desktop')).toBe(true);
        expect(hasInteractiveDriverAction('Application.Launch("app.exe"); var title = window.Title;', 'desktop')).toBe(false);

        // Console: real invocation vs comment
        expect(hasInteractiveDriverAction("execFileSync('node', ['cli.js', 'verify']);", 'console')).toBe(true);
        expect(hasInteractiveDriverAction('// execFileSync("node", ["cli.js"])', 'console')).toBe(false);

        // Mobile: Maestro unquoted YAML keys and Flutter WidgetTester
        expect(hasInteractiveDriverAction('appId: com.example.app\n---\n- tapOn: "login-btn"\n- inputText: "user"', 'mobile')).toBe(true);
        expect(hasInteractiveDriverAction('appId: com.example.app\n---\n- assertVisible: "HomeScreen"', 'mobile')).toBe(false);
      });

      it('matchesElementIdentifier enforces token boundaries to block substring collisions (ADV-CHG-094-004)', () => {
        const testBody = 'await page.getByTestId("email-confirm").fill("a@b.com");';
        expect(matchesElementIdentifier(testBody, 'email-confirm')).toBe(true);
        expect(matchesElementIdentifier(testBody, 'email')).toBe(false);

        const saveBody = 'await page.locator("#save-draft").click();';
        expect(matchesElementIdentifier(saveBody, 'save-draft')).toBe(true);
        expect(matchesElementIdentifier(saveBody, 'save')).toBe(false);
      });

      it('evaluateUiComponentCoverage evaluates alias groups, smoke-only failures, display-only pass, and opt-out directly', () => {
        const multiAttrComponent =
          '<form data-testid="login-form"><input data-testid="email-input" id="email" name="userEmail" aria-label="Email" /><button data-testid="submit-btn">Go</button></form>';

        // Multi-attribute control covered via getByTestId alias (ADV-CHG-094-002)
        const fullPass = evaluateUiComponentCoverage(
          'LoginForm',
          [
            {
              relPath: 'tests/e2e/login-form.e2e.ts',
              content: [
                "import { test } from '@playwright/test';",
                "test('LoginForm interactive', async ({ page }) => {",
                "  await page.goto('http://localhost:3000/login');",
                "  await page.getByTestId('login-form').isVisible();",
                "  await page.getByTestId('email-input').fill('alice@example.com');",
                "  await page.getByTestId('submit-btn').click();",
                '});',
              ].join('\n'),
            },
          ],
          'web',
          true,
          { componentContent: multiAttrComponent, verifyInteractiveElements: true }
        );
        expect(fullPass.tested).toBe(true);

        // Missing submit-btn reports only primaryId
        const partialFail = evaluateUiComponentCoverage(
          'LoginForm',
          [
            {
              relPath: 'tests/e2e/login-form.e2e.ts',
              content: [
                "import { test } from '@playwright/test';",
                "test('LoginForm partial', async ({ page }) => {",
                "  await page.getByTestId('login-form').isVisible();",
                "  await page.getByLabel('Email').fill('alice@example.com');",
                '});',
              ].join('\n'),
            },
          ],
          'web',
          true,
          { componentContent: multiAttrComponent, verifyInteractiveElements: true }
        );
        expect(partialFail.tested).toBe(false);
        expect(partialFail.missingInteractiveActions).toBeFalsy();
        expect(partialFail.untestedElements).toEqual(['submit-btn']);

        // Opt-out disables interactive checks
        const optOutPass = evaluateUiComponentCoverage(
          'LoginForm',
          [
            {
              relPath: 'tests/e2e/login-form.e2e.ts',
              content: "import { test } from '@playwright/test'; test('LoginForm', async ({ page }) => { await page.goto('http://localhost:3000'); });",
            },
          ],
          'web',
          true,
          { componentContent: multiAttrComponent, verifyInteractiveElements: false }
        );
        expect(optOutPass.tested).toBe(true);
      });
    });

    describe('End-to-End Quality Gate Contracts (auditUiComponents & verifyQualityGate)', () => {
      it('rejects Blazor .razor component with multiple interactive controls when only a shallow Page.GotoAsync smoke test exists, and passes with full Playwright E2E coverage', () => {
        const tmpDir = createTempWorkspace('ai-sdlc-chg094-blazor-');
        try {
          writeWorkspaceFile(
            tmpDir,
            'quality-policy.yaml',
            [
              'version: "1.0"',
              'project: "Blazor Orders App"',
              'enforcement_mode: "STRICT"',
              'scope:',
              '  target_directories: ["src"]',
            ].join('\n')
          );

          writeWorkspaceFile(
            tmpDir,
            'src/Pages/OrdersPage.razor',
            [
              '@page "/orders"',
              '@* <button data-testid="commented-razor-btn">Ignored</button> *@',
              '<EditForm Model="@order" data-testid="orders-form">',
              '  <InputText @bind-Value="order.Customer" data-testid="customer-input" />',
              '  <BootstrapInput @bind-Value="order.Notes" id="notes-input" />',
              '  <button type="submit" data-testid="save-order-btn">Save</button>',
              '</EditForm>',
              '<Table TItem="OrderItem" data-testid="orders-table" />',
              '<div @onclick="RefreshOrders" data-testid="refresh-orders-trigger">Refresh</div>',
              '<button data-testid="delete-row-@item.Id">Delete</button>',
            ].join('\n')
          );

          // 1. Shallow smoke-only Page.GotoAsync test -> MUST FAIL
          writeWorkspaceFile(
            tmpDir,
            'tests/e2e/OrdersPageTests.cs',
            [
              'using Microsoft.Playwright;',
              '[Trait("Component", "OrdersPage")]',
              'public class OrdersPageTests {',
              '  public async Task OrdersPage_Loads() {',
              '    await Page.GotoAsync("http://localhost:5000/orders");',
              '  }',
              '}',
            ].join('\n')
          );

          const smokeBlocked = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
          expect(smokeBlocked.success).toBe(false);
          expect(smokeBlocked.untestedUiComponents).toHaveLength(1);
          expect(smokeBlocked.untestedUiComponents[0]).toMatchObject({
            file: 'src/Pages/OrdersPage.razor',
            componentName: 'OrdersPage',
            missingInteractiveActions: true,
          });
          expect(smokeBlocked.untestedUiComponents[0].interactiveElementCount).toBe(7);
          expect(smokeBlocked.untestedUiComponents[0].untestedElements).toEqual([
            'orders-form',
            'customer-input',
            'notes-input',
            'save-order-btn',
            'orders-table',
            'refresh-orders-trigger',
          ]);

          // 2. Full Playwright E2E test exercising interactive actions & all static identifiers -> MUST PASS
          writeWorkspaceFile(
            tmpDir,
            'tests/e2e/OrdersPageTests.cs',
            [
              'using Microsoft.Playwright;',
              '[Trait("Component", "OrdersPage")]',
              'public class OrdersPageTests {',
              '  public async Task OrdersPage_InteractiveWorkflow() {',
              '    await Page.GotoAsync("http://localhost:5000/orders");',
              '    await Page.GetByTestId("orders-form").IsVisibleAsync();',
              '    await Page.GetByTestId("customer-input").FillAsync("Acme Corp");',
              '    await Page.Locator("#notes-input").FillAsync("Urgent delivery");',
              '    await Page.GetByTestId("save-order-btn").ClickAsync();',
              '    await Page.GetByTestId("orders-table").IsVisibleAsync();',
              '    await Page.GetByTestId("refresh-orders-trigger").ClickAsync();',
              '  }',
              '}',
            ].join('\n')
          );

          const fullPassed = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
          expect(fullPassed.untestedUiComponents).toEqual([]);
          expect(fullPassed.success).toBe(true);
        } finally {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      });

      it('blocks ADV-CHG-094-001 string-literal spoofing and ADV-CHG-094-004 substring collision in verifyQualityGate', () => {
        const tmpDir = createTempWorkspace('ai-sdlc-chg094-adv-');
        try {
          writeWorkspaceFile(
            tmpDir,
            'quality-policy.yaml',
            [
              'version: "1.0"',
              'project: "Adversarial UI Gate App"',
              'enforcement_mode: "STRICT"',
              'scope:',
              '  target_directories: ["src"]',
            ].join('\n')
          );

          writeWorkspaceFile(
            tmpDir,
            'src/components/SignupForm.tsx',
            [
              'export function SignupForm() {',
              '  return (',
              '    <form data-testid="signup-form">',
              '      <input data-testid="email" />',
              '      <input data-testid="email-confirm" />',
              '    </form>',
              '  );',
              '}',
            ].join('\n')
          );

          // ADV-CHG-094-001: string-literal spoofing with Page.GotoAsync
          writeWorkspaceFile(
            tmpDir,
            'tests/e2e/signup-form.e2e.ts',
            [
              "import { test } from '@playwright/test';",
              "test('SignupForm should .click(x) on signup-form email email-confirm', async ({ page }) => {",
              "  await page.goto('http://localhost:3000/signup');",
              '});',
            ].join('\n')
          );

          const spoofBlocked = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
          expect(spoofBlocked.success).toBe(false);
          expect(spoofBlocked.untestedUiComponents[0].missingInteractiveActions).toBe(true);

          // ADV-CHG-094-004: real click/fill on email-confirm only must NOT cover "email"
          writeWorkspaceFile(
            tmpDir,
            'tests/e2e/signup-form.e2e.ts',
            [
              "import { test } from '@playwright/test';",
              "test('SignupForm partial', async ({ page }) => {",
              "  await page.goto('http://localhost:3000/signup');",
              "  await page.getByTestId('signup-form').isVisible();",
              "  await page.getByTestId('email-confirm').fill('user@example.com');",
              '});',
            ].join('\n')
          );

          const collisionBlocked = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
          expect(collisionBlocked.success).toBe(false);
          expect(collisionBlocked.untestedUiComponents[0].untestedElements).toEqual(['email']);
        } finally {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      });

      it('enforces XAML x:Name / AutomationProperties.AutomationId and Maestro YAML unquoted tapOn:/inputText:', () => {
        const tmpDir = createTempWorkspace('ai-sdlc-chg094-xaml-maestro-');
        try {
          writeWorkspaceFile(
            tmpDir,
            'quality-policy.yaml',
            [
              'version: "1.0"',
              'project: "Desktop & Mobile App"',
              'enforcement_mode: "STRICT"',
              'scope:',
              '  target_directories: ["src"]',
            ].join('\n')
          );

          writeWorkspaceFile(
            tmpDir,
            'src/windows/OrderDialog.xaml',
            [
              '<Window x:Class="OrderDialog">',
              '  <TextBox x:Name="CustomerBox" />',
              '  <Button AutomationProperties.AutomationId="ConfirmOrderBtn" Content="Confirm" />',
              '</Window>',
            ].join('\n')
          );

          writeWorkspaceFile(
            tmpDir,
            'tests/desktop/OrderDialogFlaUITests.cs',
            [
              'using FlaUI.UIA3;',
              '[Trait("Component", "OrderDialog")]',
              'public class OrderDialogFlaUITests {',
              '  public void OrderDialog_Confirm() {',
              '    var app = Application.Launch("app.exe");',
              '    window.FindFirstDescendant(cf => cf.ByName("CustomerBox")).AsTextBox().Enter("Alice");',
              '    window.FindFirstDescendant(cf => cf.ByAutomationId("ConfirmOrderBtn")).AsButton().Click();',
              '  }',
              '}',
            ].join('\n')
          );

          const policy = createDefaultQualityPolicy();
          const desktopResults = auditUiComponents(tmpDir, { ...policy, target_directories: ['src'] });
          expect(desktopResults).toEqual([]);

          // Maestro mobile flow with unquoted tapOn: / inputText:
          expect(
            isUiComponentTested(
              'LoginScreen',
              [
                {
                  relPath: 'tests/mobile/login.yaml',
                  content: [
                    'appId: com.example.mobile',
                    '---',
                    '- assertVisible: "LoginScreen"',
                    '- tapOn: "email-field"',
                    '- inputText: "alice@example.com"',
                    '- tapOn: "login-submit"',
                  ].join('\n'),
                },
              ],
              'mobile',
              true,
              {
                componentContent: '<input data-testid="email-field" /><button data-testid="login-submit">Login</button>',
                verifyInteractiveElements: true,
              }
            )
          ).toBe(true);
        } finally {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      });

      it('preserves backward compatibility for display-only components (0 interactive elements) and supports verifyUiInteractiveElements: false opt-out', () => {
        const tmpDir = createTempWorkspace('ai-sdlc-chg094-compat-');
        try {
          writeWorkspaceFile(
            tmpDir,
            'quality-policy.yaml',
            [
              'version: "1.0"',
              'project: "Compat App"',
              'enforcement_mode: "STRICT"',
              'scope:',
              '  target_directories: ["src"]',
            ].join('\n')
          );

          writeWorkspaceFile(
            tmpDir,
            'src/components/StaticBanner.tsx',
            'export function StaticBanner() { return <section><h1>Welcome</h1><table><tr><td>Info</td></tr></table></section>; }\n'
          );
          writeWorkspaceFile(
            tmpDir,
            'tests/e2e/static-banner.e2e.ts',
            "import { test } from '@playwright/test'; test('StaticBanner', async ({ page }) => { await page.goto('http://localhost:3000'); });\n"
          );

          const displayOnlyPass = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
          expect(displayOnlyPass.untestedUiComponents).toEqual([]);
          expect(displayOnlyPass.success).toBe(true);

          // Add an interactive component with smoke-only test and disable via option
          writeWorkspaceFile(
            tmpDir,
            'src/components/ActionBar.tsx',
            'export function ActionBar() { return <button data-testid="run-action">Run</button>; }\n'
          );
          writeWorkspaceFile(
            tmpDir,
            'tests/e2e/action-bar.e2e.ts',
            "import { test } from '@playwright/test'; test('ActionBar', async ({ page }) => { await page.goto('http://localhost:3000'); });\n"
          );

          const blockedByDefault = verifyQualityGate({ rootDir: tmpDir, requireCoverageReport: false });
          expect(blockedByDefault.success).toBe(false);
          expect(blockedByDefault.untestedUiComponents).toHaveLength(1);

          const disabledViaOption = verifyQualityGate({
            rootDir: tmpDir,
            requireCoverageReport: false,
            verifyUiInteractiveElements: false,
          });
          expect(disabledViaOption.untestedUiComponents).toEqual([]);
          expect(disabledViaOption.success).toBe(true);
        } finally {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      });

      it('covers decomposition helpers readOpeningTagEnd, findMatchingUiTests, buildCoverageEvaluationResult, and toUntestedUiComponentItem directly', () => {
        expect(readOpeningTagEnd('<button onClick={() => 1}>', 0)).toBe(26);
        expect(readOpeningTagEnd('<button unclosed', 0)).toBe(-1);

        const tests = [
          { relPath: 'tests/e2e/login.e2e.ts', content: "import { test } from '@playwright/test'; test('LoginView', async ({ page }) => { await page.goto('/'); });" },
        ];
        expect(findMatchingUiTests('LoginView', tests, 'web', true)).toHaveLength(1);
        expect(findMatchingUiTests('OtherView', tests, 'web', true)).toHaveLength(0);

        const evalRes = buildCoverageEvaluationResult(2, true, ['btn-a']);
        expect(evalRes).toEqual({
          tested: false,
          interactiveElementCount: 2,
          missingInteractiveActions: true,
          untestedElements: ['btn-a'],
        });
        expect(toUntestedUiComponentItem('src/LoginView.tsx', 'LoginView', evalRes)).toEqual({
          file: 'src/LoginView.tsx',
          componentName: 'LoginView',
          interactiveElementCount: 2,
          missingInteractiveActions: true,
          untestedElements: ['btn-a'],
        });
        expect(
          auditSingleUiComponent(process.cwd(), 'src/domain/calc.ts', [], createDefaultQualityPolicy(), true, true)
        ).toBeNull();
      });

      it('does not let unspaced < comparisons (0 <items.length or @if (i <count) { ... }) swallow or abort subsequent UI tags (BLK-ADV-094-001)', () => {
        const tsxUnspaced = [
          'if (0 <items.length) { return null; }',
          "return <button data-testid='submit-btn'>Submit</button>;",
        ].join('\n');
        const tsxSummary = extractInteractiveUiElements(tsxUnspaced);
        expect(tsxSummary.interactiveCount).toBe(1);
        expect(tsxSummary.elementIds).toEqual(['submit-btn']);

        const razorIfUnspaced = "@if (i <count) { <button data-testid='add-btn'>Add</button> }";
        const razorSummary = extractInteractiveUiElements(razorIfUnspaced);
        expect(razorSummary.interactiveCount).toBe(1);
        expect(razorSummary.elementIds).toEqual(['add-btn']);
        expect(isInvalidTagToken('a;b', 1, 0)).toBe(true);
        expect(isInvalidTagToken('a;b', 1, 1)).toBe(false);
        expect(isInvalidTagToken('a<b', 1, 0)).toBe(true);
      });
    });
  });
});
