/**
 * AI-SDLC: CHG-084 Unit Tests for Gherkin Compiler & Step Verifier Helpers
 * Cites: TSK-084-01, TSK-084-02, FR-084-01-SB-LC-GHERKIN-COMPILER, FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  assertConfinedOutputPath,
  buildHeaderLines,
  buildLifecycleOutlineLines,
  checkNoSymlinkSegments,
  compileLifecycleSneakPathFeature,
  compileStructuredBehaviourFeature,
  computeLifecycleSneakPaths,
  escapeGherkinTableCell,
  formatSbSteps,
  normalizeTag,
  sanitizeGherkinLine,
} from '../../packages/core/src/verifiers/gherkin-compiler.js';
import {
  asStringArray,
  buildFencedFeatureSpec,
  checkGherkinInSync,
  checkStrictStepBindings,
  compileLcFromFrontmatter,
  compileSbFromFrontmatter,
  createSyncCheckState,
  extractGherkinFeatures,
  isSyncStateClean,
  resolveFeatureSpecFromFile,
  runSyncCheckForFile,
  shouldEnforceStrictStepBindings,
  toStepVerifierLanguage,
  writeExtractedFeatureFile,
} from '../../packages/core/src/verifiers/gherkin.js';
import {
  formatTsSpecEntry,
  scaffoldGherkinSteps,
  toRegexWithPlaceholders,
} from '../../packages/core/src/verifiers/gherkin-scaffold.js';
import { resolvePolyglotLanguage } from '../../packages/core/src/verifiers/polyglot-registry.js';
import {
  applyQuantifierToState,
  buildStepDef,
  collectExpandedSteps,
  consumeCharClass,
  cucumberExprToRegex,
  definitionMatchesStep,
  expandScenarioSteps,
  extractBalancedBlock,
  extractPythonFunctionBody,
  extractTsArrowOrFnBody,
  handleParenStep,
  isLookaroundPrefix,
  isPendingBody,
  isSafeStepRegex,
  isUnsafeEscape,
  makeDiagnostic,
  parseBraceQuantifier,
  parseCsSteps,
  parseGoSteps,
  parsePolyglotStepDefinitions,
  parsePySteps,
  parseQuotedPattern,
  parseRsSteps,
  parseTsStepSpecsFallback,
  parseTsSteps,
  scanTrailingQuantifier,
  skipGroupHeader,
  skipStringLiteral,
  stepRegexScanner,
  stripCommentsForPendingCheck,
  verifyFeatureStepBindings,
} from '../../packages/core/src/verifiers/gherkin-step-verifier.js';
import {
  buildGherkinViolations,
  countTotalGherkinIssues,
  mapStepBindingViolation,
  printGherkinVerifyConsole,
  printStepBindingIssues,
} from '../../packages/cli/src/commands/verify.js';

describe('CHG-084 Gherkin Compiler & Step Verifier Helpers', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg084-helpers-'));
  });

  afterEach(() => {
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('covers gherkin-compiler helper functions', () => {
    expect(sanitizeGherkinLine('hello\r\n\u2028\u2029\u0085\u0007world')).toBe('hello world');
    expect(escapeGherkinTableCell('a|b\\c\nd')).toBe('a\\|b\\\\c d');
    expect(() => checkNoSymlinkSegments(tmpDir, 'nonexistent/a.feature')).not.toThrow();
    expect(normalizeTag('SB-084-01')).toBe('@SB-084-01');
    expect(buildHeaderLines('en', 'specs/x.md')).toEqual(['# language: en', '# Source: specs/x.md']);
    expect(formatSbSteps('en', ['g1'], 'w1', ['t1']).length).toBe(3);
    expect(buildLifecycleOutlineLines('en', 'LC', [{ state: 'A', trigger: 't' }]).length).toBeGreaterThan(5);
    expect(() => assertConfinedOutputPath(tmpDir, '')).toThrow(/ERR_PATH_TRAVERSAL_DETECTED/);
    expect(() => assertConfinedOutputPath(tmpDir, path.join(tmpDir, '.git', 'x.feature'))).toThrow(
      /ERR_PATH_TRAVERSAL_DETECTED/
    );
    expect(() =>
      compileStructuredBehaviourFeature({ id: 'SB-084-EMPTY', title: 'Invalid', when: '', then: [] })
    ).toThrow(/ERR_INVALID_SB_SPEC/);
    expect(computeLifecycleSneakPaths({ states: [], transitions: [] })).toEqual([]);
    const lcEs = compileLifecycleSneakPathFeature({
      id: 'LC-084-ES',
      title: 'Ciclo en Español',
      status: 'active',
      body: '## Propósito\nPrueba.\n## Semántica de Estados\nDetalle.\n',
      states: [{ id: 'INICIO', terminal: false }, { id: 'FIN', terminal: false }],
      transitions: [{ from: ['INICIO'], trigger: 'avanzar', to: 'FIN' }],
    });
    expect(lcEs?.language).toBe('es');
  });

  it('covers gherkin.ts & gherkin-scaffold.ts helper functions', () => {
    expect(asStringArray(['a', 1])).toEqual(['a', '1']);
    expect(asStringArray(null)).toEqual([]);
    expect(toStepVerifierLanguage('ts')).toBe('typescript');
    expect(toStepVerifierLanguage('java')).toBeNull();
    expect(shouldEnforceStrictStepBindings('SB-084-01', 'structured-behaviour')).toBe(true);
    expect(shouldEnforceStrictStepBindings('FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY', 'fenced')).toBe(false);
    expect(toRegexWithPlaceholders('state "<state>"')).toBe('^state "([^"]+)"$');
    expect(formatTsSpecEntry({ keyword: 'Given', text: 'a step' })).toContain("'given'");
    expect(resolvePolyglotLanguage('unknown-lang')).toBeUndefined();

    const prodDir = path.join(tmpDir, 'specs', 'product');
    fs.mkdirSync(prodDir, { recursive: true });
    const sbPath = path.join(prodDir, 'SB-084-HELPER.md');
    fs.writeFileSync(
      sbPath,
      ['---', 'id: SB-084-HELPER', 'type: structured-behaviour', 'title: Helper SB', 'when: action runs', 'then:', '  - result holds', '---'].join('\n'),
      'utf-8'
    );
    const syncState = createSyncCheckState(false);
    runSyncCheckForFile(tmpDir, sbPath, syncState);
    expect(isSyncStateClean(syncState, [])).toBe(false);
    expect(buildFencedFeatureSpec(tmpDir, sbPath, 'X', {}, 'no blocks')).toBeNull();
    const spec = resolveFeatureSpecFromFile(tmpDir, sbPath);
    expect(spec?.id).toBe('SB-084-HELPER');
    expect(writeExtractedFeatureFile(tmpDir, sbPath, spec!).featureName).toBe('SB-084-HELPER');
    expect(compileSbFromFrontmatter({ title: 'T', when: 'w', then: ['t'] }, 'SB-1', '', 'a.md').id).toBe('SB-1');
    expect(compileLcFromFrontmatter({ status: 'draft' }, 'LC-1', '', 'a.md')).toBeNull();
    expect(extractGherkinFeatures({ rootDir: tmpDir }).success).toBe(true);
    const sync = checkGherkinInSync({ rootDir: tmpDir, featuresOnly: true });
    expect(sync.inSync).toBe(true);
    checkStrictStepBindings(tmpDir, path.join(tmpDir, 'tests', 'features', 'sb-084-helper.feature'), 'SB-084-HELPER', 'structured-behaviour', {
      outOfSyncFiles: [],
      missingFiles: [],
      missingStepFiles: [],
      stepLanguageMismatches: [],
      compilerErrors: [],
      stepBindingIssues: [],
      expectedRelPaths: new Set(),
      totalFeatures: 0,
      featuresOnly: false,
    });
    expect(scaffoldGherkinSteps({ rootDir: tmpDir, featurePath: 'missing.feature', lang: 'typescript', allowFallback: true }).success).toBe(false);
  });

  it('covers gherkin-step-verifier.ts & CLI verify.ts helper functions', () => {
    expect(parseBraceQuantifier('a{1,4}', 1).valid).toBe(true);
    expect(scanTrailingQuantifier('a+', 1, false)?.unbounded).toBe(true);
    expect(consumeCharClass('[a-z]', 0)).toBe(4);
    expect(isLookaroundPrefix('(?=a)', 0)).toBe(true);
    expect(skipGroupHeader('(?:a)', 0)).toBe(2);
    expect(isUnsafeEscape('\\1', 0)).toBe(true);
    const st = { stack: [], consecutiveRepeating: 0, totalRepeating: 0 };
    expect(applyQuantifierToState('a+', 0, false, undefined, st).safe).toBe(true);
    expect(stepRegexScanner('a', 0, st).safe).toBe(true);
    expect(handleParenStep('()', 0, '(', st).safe).toBe(true);
    expect(isSafeStepRegex('^[a-z]+$')).toBe(true);
    expect(stripCommentsForPendingCheck('// c\nx', 'typescript')).toBe('x');
    expect(isPendingBody('', 'typescript')).toBe(true);
    expect(extractBalancedBlock('{a}', 0, '{', '}').body).toBe('a');
    expect(skipStringLiteral('"abc"', 0, '"')).toBe(5);
    expect(parseQuotedPattern('"hi"')?.pattern).toBe('hi');
    expect(buildStepDef('hi', false, 'return 1;', 'typescript').isPending).toBe(false);
    expect(extractTsArrowOrFnBody('() => { return 1; }', 0)).toContain('return 1');
    expect(parseTsStepSpecsFallback('const STEP_SPECS = [["given", "x"]]; export function registerSteps() {}').length).toBe(1);
    expect(parseTsSteps('registry.given("x", () => "ok");').length).toBe(1);
    expect(extractPythonFunctionBody(['def f():', '    return 1'], 0)).toBe('return 1');
    expect(parsePySteps('@given("x")\ndef f():\n    return 1').length).toBe(1);
    expect(parseGoSteps('ctx.Step(`^x$`, func() error { return fmt.Errorf("e") })').length).toBe(1);
    expect(parseRsSteps('#[given("x")]\nfn f() { assert!(true); }').length).toBe(1);
    expect(parseCsSteps('[Given("x")]\npublic void F() { Assert.True(true); }').length).toBe(1);
    expect(expandScenarioSteps({ name: 'S', tags: [], isOutline: true, steps: [{ keyword: 'Given', text: '<x>' }], examples: [{ x: '1' }] })).toEqual(['1']);
    expect(cucumberExprToRegex('val {string}').test('val "a"')).toBe(true);
    expect(definitionMatchesStep({ pattern: 'a', isRegex: false, isPending: false, isUnsafeRegex: false }, 'a')).toBe(true);
    expect(makeDiagnostic('f.ts', 's', 'typescript', 'undefined', 'm').code).toBe('AISDLC005');
    expect(collectExpandedSteps('Feature: F\n  Scenario: S\n    Given x')).toEqual(['x']);
    expect(parsePolyglotStepDefinitions('', 'typescript')).toEqual([]);
    expect(verifyFeatureStepBindings({ rootDir: tmpDir, featurePath: 'a', stepFilePath: 'b', language: 'typescript' })).toEqual([]);

    const diag = makeDiagnostic('tests/steps/x.steps.ts', 'step x', 'typescript', 'pending', 'Pending step');
    expect(mapStepBindingViolation(diag).code).toBe('AISDLC005');
    const syncRes = {
      inSync: false,
      missingFiles: [],
      outOfSyncFiles: [],
      compilerErrors: ['err1'],
      stepBindingIssues: [diag],
      totalFeatures: 1,
    };
    expect(countTotalGherkinIssues(syncRes)).toBe(2);
    expect(buildGherkinViolations(syncRes).length).toBe(2);
    printStepBindingIssues([diag]);
    printGherkinVerifyConsole(syncRes);
  });
});
