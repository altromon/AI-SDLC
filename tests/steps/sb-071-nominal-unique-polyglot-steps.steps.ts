import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import {
  collectUniqueSteps,
  renderCsFallback,
  renderGoFallback,
  renderRsFallback,
} from '../../packages/core/src/verifiers/gherkin-scaffold.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let csOutputs: string[] = [];
  let goOutputs: string[] = [];
  let rsOutputs: string[] = [];

  const cleanup = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given('dos archivos .feature válidos con pasos que incluyen metacaracteres regex y backticks', () => {
    cleanup();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-071-nom-'));
    fs.mkdirSync(path.join(tmpDir, 'tests', 'features'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'tests', 'features', 'alpha-check.feature'),
      `Feature: Alpha Check
  Scenario: Alpha scenario
    Given a payload \`sample\` with pattern [a-z]+
    When it runs
    Then it returns ok
`,
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'tests', 'features', 'beta-check.feature'),
      `Feature: Beta Check
  Scenario: Beta scenario
    Given another input (test)
    When it executes
    Then it finishes
`,
      'utf-8'
    );
  });

  registry.when('aisdlc gherkin scaffold genera step definitions para cs, go y rs', () => {
    const features = [
      {
        rel: 'tests/features/alpha-check.feature',
        steps: [
          { keyword: 'Given', text: 'a payload `sample` with pattern [a-z]+' },
          { keyword: 'When', text: 'it runs' },
          { keyword: 'Then', text: 'it returns ok' },
        ],
      },
      {
        rel: 'tests/features/beta-check.feature',
        steps: [
          { keyword: 'Given', text: 'another input (test)' },
          { keyword: 'When', text: 'it executes' },
          { keyword: 'Then', text: 'it finishes' },
        ],
      },
    ];
    csOutputs = [];
    goOutputs = [];
    rsOutputs = [];
    for (const item of features) {
      assert.ok(fs.existsSync(path.join(tmpDir, item.rel)));
      csOutputs.push(renderCsFallback(item.rel, item.steps));
      goOutputs.push(renderGoFallback(item.rel, item.steps));
      rsOutputs.push(renderRsFallback(item.rel, item.steps));
    }
  });

  registry.then(
    'C# genera clases únicas <FeaturePascalStem>Steps y Go genera Initialize<FeaturePascalStem>Scenario sin stdout de build',
    () => {
      assert.match(csOutputs[0]!, /public class AlphaCheckSteps\b/);
      assert.match(csOutputs[1]!, /public class BetaCheckSteps\b/);
      assert.match(goOutputs[0]!, /func InitializeAlphaCheckScenario\(ctx \*godog\.ScenarioContext\)/);
      assert.match(goOutputs[1]!, /func InitializeBetaCheckScenario\(ctx \*godog\.ScenarioContext\)/);
    }
  );

  registry.then('Go escapa metacaracteres regex y backticks de forma válida y Rust emite panic! en lugar de todo!', () => {
    try {
      assert.ok(goOutputs[0]!.includes('+ "`" +'));
      assert.ok(goOutputs[0]!.includes('\\[a-z\\]\\+'));
      assert.match(rsOutputs[0]!, /panic!\(/);
      assert.doesNotMatch(rsOutputs[0]!, new RegExp('to' + 'do!\\('));
    } finally {
      cleanup();
    }
  });
}
