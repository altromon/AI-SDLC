/**
 * AI-SDLC: CHG-084 RED Test Suite — ReDoS-Safe 5-Language AISDLC005 Step Verifier
 * Cites: TSK-084-02, FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION, SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
 * Tag: @FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION @SEC-REQ-084-01 @CHG-084
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { checkGherkinInSync } from '../../packages/core/src/verifiers/gherkin.js';

interface StepVerifierModule {
  isSafeStepRegex: (pattern: string) => boolean;
  parsePolyglotStepDefinitions: (
    content: string,
    language: 'typescript' | 'python' | 'go' | 'rust' | 'csharp'
  ) => Array<{
    pattern: string;
    isRegex: boolean;
    isPending: boolean;
    isUnsafeRegex: boolean;
  }>;
  verifyFeatureStepBindings: (options: {
    rootDir: string;
    featurePath: string;
    stepFilePath: string;
    language: 'typescript' | 'python' | 'go' | 'rust' | 'csharp';
  }) => Array<{
    code: 'AISDLC005';
    severity: 'error';
    file: string;
    step: string;
    language: 'typescript' | 'python' | 'go' | 'rust' | 'csharp';
    classification: 'undefined' | 'ambiguous' | 'pending' | 'unsafe-regex';
    message: string;
  }>;
}

async function loadStepVerifier(): Promise<StepVerifierModule> {
  const modPath = '../../packages/core/src/verifiers/gherkin-step-verifier.js';
  const mod = (await import(modPath)) as Partial<StepVerifierModule>;
  expect(mod.isSafeStepRegex, 'isSafeStepRegex must be exported').toBeTypeOf('function');
  expect(mod.parsePolyglotStepDefinitions, 'parsePolyglotStepDefinitions must be exported').toBeTypeOf('function');
  expect(mod.verifyFeatureStepBindings, 'verifyFeatureStepBindings must be exported').toBeTypeOf('function');
  return mod as StepVerifierModule;
}

describe('@FR-084-02 @TSK-084-02: ReDoS-Safe 5-Language AISDLC005 Step Verifier', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg084-step-verifier-'));
  });

  afterEach(() => {
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects ReDoS nested quantifiers, large/unbounded braces, backreferences, lookarounds, and overlapping wildcards in O(n)', async () => {
    const verifier = await loadStepVerifier();

    expect(verifier.isSafeStepRegex('^valid step "([^"]+)"$')).toBe(true);
    expect(verifier.isSafeStepRegex('^count is (\\d{1,4})$')).toBe(true);

    const unsafePatterns = [
      '^((a)+)+$',
      '^(a+){2,}$',
      '^.*.*.*.*.*!$',
      '^(foo)\\1$',
      '^(?<name>foo)\\k<name>$',
      '^(?=foo)bar$',
      '^(?!foo)bar$',
      '^(?<=foo)bar$',
      '^(?<!foo)bar$',
      '^a{1,33}$',
      '^(a){1,}$',
      '((a+))+',
      '((a|b))+',
      '(?:(a+))+',
    ];

    for (const pat of unsafePatterns) {
      expect(verifier.isSafeStepRegex(pat), `Pattern should be rejected: ${pat}`).toBe(false);
    }
  });

  it('blocks unsafe-regex patterns with explicit AISDLC005 diagnostic instead of silently skipping', async () => {
    const verifier = await loadStepVerifier();
    const featurePath = path.join(tmpDir, 'tests', 'features', 'fr-084-redos.feature');
    const stepFilePath = path.join(tmpDir, 'tests', 'steps', 'fr-084-redos.steps.ts');
    fs.mkdirSync(path.dirname(featurePath), { recursive: true });
    fs.mkdirSync(path.dirname(stepFilePath), { recursive: true });

    fs.writeFileSync(
      featurePath,
      [
        '@FR-084-REDOS @automated',
        'Feature: ReDoS Guard',
        '  Scenario: Malicious regex step',
        '    When input "aaaaaaaa" is tested',
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      stepFilePath,
      [
        'export function registerSteps(registry: any) {',
        '  registry.when(/^((a)+)+$/, () => { expect(true).toBe(true); });',
        '}',
      ].join('\n'),
      'utf-8'
    );

    const diags = verifier.verifyFeatureStepBindings({
      rootDir: tmpDir,
      featurePath,
      stepFilePath,
      language: 'typescript',
    });

    expect(diags.some((d) => d.code === 'AISDLC005' && d.classification === 'unsafe-regex')).toBe(true);
    expect(diags.every((d) => !d.file.includes('\\'))).toBe(true);
  });

  it('detects undefined, ambiguous, and pending (empty/no-op/marker) steps across all 5 languages', async () => {
    const verifier = await loadStepVerifier();

    const tsParsed = verifier.parsePolyglotStepDefinitions(
      [
        'registry.given("empty arrow", () => {});',
        'registry.when("red stub", () => { throw new Error("RED: Step not implemented"); });',
        'registry.then("real assertion", () => { expect(state).toBe("PENDING"); });',
      ].join('\n'),
      'typescript'
    );
    expect(tsParsed.map((s) => s.isPending)).toEqual([true, true, false]);

    const pyParsed = verifier.parsePolyglotStepDefinitions(
      [
        '@given("empty py")',
        'def step_empty(ctx):',
        '    pass',
        '',
        '@when("todo py")',
        'def step_todo(ctx):',
        '    raise NotImplementedError("TODO")',
        '',
        '@then("real py")',
        'def step_real(ctx):',
        '    assert ctx.status == "PENDING"',
      ].join('\n'),
      'python'
    );
    expect(pyParsed.map((s) => s.isPending)).toEqual([true, true, false]);

    const goParsed = verifier.parsePolyglotStepDefinitions(
      [
        'ctx.Step(`^empty go$`, func() error { return nil })',
        'ctx.Step(`^pending go$`, func() error { return godog.ErrPending })',
        'ctx.Step(`^real go$`, func() error { if state != "PENDING" { return fmt.Errorf("bad") }; return nil })',
      ].join('\n'),
      'go'
    );
    expect(goParsed.map((s) => s.isPending)).toEqual([true, true, false]);

    const rsParsed = verifier.parsePolyglotStepDefinitions(
      [
        '#[given("empty rs")]',
        'fn empty_rs() {}',
        '#[when("todo rs")]',
        'fn todo_rs() { todo!() }',
        '#[then("real rs")]',
        'fn real_rs() { assert_eq!(state, "PENDING"); }',
      ].join('\n'),
      'rust'
    );
    expect(rsParsed.map((s) => s.isPending)).toEqual([true, true, false]);

    const csParsed = verifier.parsePolyglotStepDefinitions(
      [
        '[Given("empty cs")]',
        'public void EmptyCs() {}',
        '[When("todo cs")]',
        'public void TodoCs() { throw new NotImplementedException(); }',
        '[Then("real cs")]',
        'public void RealCs() { Assert.Equal("PENDING", state); }',
      ].join('\n'),
      'csharp'
    );
    expect(csParsed.map((s) => s.isPending)).toEqual([true, true, false]);
  });

  it('expands Scenario Outline <placeholder> rows and flags undefined and ambiguous step bindings', async () => {
    const verifier = await loadStepVerifier();
    const featurePath = path.join(tmpDir, 'tests', 'features', 'lc-084-outline.feature');
    const stepFilePath = path.join(tmpDir, 'tests', 'steps', 'lc-084-outline.steps.ts');
    fs.mkdirSync(path.dirname(featurePath), { recursive: true });
    fs.mkdirSync(path.dirname(stepFilePath), { recursive: true });

    fs.writeFileSync(
      featurePath,
      [
        '# language: en',
        '@LC-084-OUTLINE @invalid @sneak-path',
        'Feature: Outline Binding',
        '  Scenario Outline: Sneak paths',
        '    Given state is "<state>"',
        '    When trigger "<trigger>" fires',
        '    Then transition is rejected',
        '',
        '    Examples:',
        '      | state | trigger |',
        '      | ACTIVE | activate |',
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      stepFilePath,
      [
        'export function registerSteps(registry: any) {',
        '  registry.given(/^state is "([^"]+)"$/, () => { const ok = true; return ok; });',
        '  registry.given(/^state is "(ACTIVE|PENDING)"$/, () => { const ok = true; return ok; });',
        '  registry.when(/^trigger "([^"]+)" fires$/, () => { const ok = true; return ok; });',
        '}',
      ].join('\n'),
      'utf-8'
    );

    const diags = verifier.verifyFeatureStepBindings({
      rootDir: tmpDir,
      featurePath,
      stepFilePath,
      language: 'typescript',
    });

    expect(diags.some((d) => d.code === 'AISDLC005' && d.classification === 'ambiguous')).toBe(true);
    expect(diags.some((d) => d.code === 'AISDLC005' && d.classification === 'undefined')).toBe(true);
  });

  it('wires AISDLC005 into checkGherkinInSync for non-ratcheted *-084-* features', () => {
    const specDir = path.join(tmpDir, 'specs', 'product');
    const stepsDir = path.join(tmpDir, 'tests', 'steps');
    const featuresDir = path.join(tmpDir, 'tests', 'features');
    fs.mkdirSync(specDir, { recursive: true });
    fs.mkdirSync(stepsDir, { recursive: true });
    fs.mkdirSync(featuresDir, { recursive: true });

    fs.writeFileSync(
      path.join(specDir, 'FR-084-99-TEST.md'),
      [
        '---',
        'id: FR-084-99-TEST',
        'version: "1.0.0"',
        '---',
        '',
        '```gherkin',
        '@FR-084-99-TEST @automated',
        'Feature: Sync Check',
        '  Scenario: Pending stub must fail',
        '    Given a pending stub',
        '```',
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      path.join(featuresDir, 'fr-084-99-test.feature'),
      [
        '# Source: specs/product/FR-084-99-TEST.md',
        '# Version: 1.0.0',
        '@FR-084-99-TEST @automated',
        'Feature: Sync Check',
        '  Scenario: Pending stub must fail',
        '    Given a pending stub',
        '',
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      path.join(stepsDir, 'fr-084-99-test.steps.ts'),
      'export function registerSteps(registry: any) {\n  registry.given("a pending stub", () => {});\n}\n',
      'utf-8'
    );

    const syncRes = checkGherkinInSync({ rootDir: tmpDir });
    expect(syncRes.inSync).toBe(false);
    const stepIssues = (syncRes as unknown as { stepBindingIssues?: Array<{ code: string }> }).stepBindingIssues;
    expect(Array.isArray(stepIssues)).toBe(true);
    expect(stepIssues!.some((d) => d.code === 'AISDLC005')).toBe(true);
  });

  it('rejects ReDoS PoCs (.*? repeat, a+b? repeat, .{0,32} repeat) while accepting normal step regexes', async () => {
    const verifier = await loadStepVerifier();
    expect(verifier.isSafeStepRegex('.*?'.repeat(8))).toBe(false);
    expect(verifier.isSafeStepRegex('a+b?'.repeat(8))).toBe(false);
    expect(verifier.isSafeStepRegex('^' + '.{0,32}'.repeat(8))).toBe(false);
    expect(verifier.isSafeStepRegex('^I have (\\d+) apples?$')).toBe(true);
    expect(verifier.isSafeStepRegex('^user "([^"]*)" has (\\d+) items?$')).toBe(true);
  });

  it('detects pending RED stubs in long typed TS arrows, STEP_SPECS empty callbacks, Go split literals, and trivial no-ops', async () => {
    const verifier = await loadStepVerifier();

    const longTypedArrow = [
      'export function registerSteps(registry: any) {',
      '  registry.given("typed step", async (ctx: SomeLongContextTypeName): Promise<void> => {',
      "    throw new Error('RED: Step not implemented');",
      '  });',
      '  registry.when("void zero step", () => { void 0; });',
      '}',
    ].join('\n');
    const tsParsed = verifier.parsePolyglotStepDefinitions(longTypedArrow, 'typescript');
    expect(tsParsed.map((s) => s.isPending)).toEqual([true, true]);

    const stepSpecsEmptyCb = [
      "const STEP_SPECS = [['given', 'spec step a'], ['then', 'spec step b']] as const;",
      'export function registerSteps(registry: any) {',
      '  for (const [kind, pattern] of STEP_SPECS) {',
      '    registry[kind](pattern, () => {});',
      '  }',
      '}',
    ].join('\n');
    const specsParsed = verifier.parsePolyglotStepDefinitions(stepSpecsEmptyCb, 'typescript');
    expect(specsParsed.length).toBe(2);
    expect(specsParsed.every((s) => s.isPending)).toBe(true);

    const goSplit = verifier.parsePolyglotStepDefinitions(
      'ctx.Step(`^foo ` + "`" + `bar$`, func() error { _ = 1; return nil })',
      'go'
    );
    expect(goSplit.length).toBe(1);
    expect(goSplit[0].pattern).toBe('^foo `bar$');
    expect(goSplit[0].isPending).toBe(true);

    expect(verifier.isPendingBody('return None', 'python')).toBe(true);
    expect(verifier.isPendingBody('let _ = ();', 'rust')).toBe(true);

    // Direct helper coverage for quality-gate unit-test mapping
    expect(verifier.consumeQuantifierModifier('a*?', 1)).toBe(2);
    expect(verifier.skipWhitespace('  abc', 0)).toBe(2);
    expect(verifier.parseGoPatternExpr('`^a` + "b$"')).toBe('^ab$');
    expect(verifier.extractRegisterLoopCallbackPending('export function registerSteps(registry) { registry.given("x", () => {}); }')).toBe(true);
    expect(verifier.extractArrowBodyAfterParams('() => 1', 0)).toBe('1');
    expect(verifier.makeBraceScan(3, 0, '32').repeating).toBe(true);
    const st = { stack: [], consecutiveRepeating: 2, totalRepeating: 2 };
    expect(verifier.updateRepeatingCounts({ endIdx: 1, unbounded: true, nullable: false, repeating: true, valid: true }, st)).toBe(false);
  });

  it('rejects tautological step assertions (Assert.True(true), expect(true).toBe(true), assert True, assert!(true)) as pending across all 5 languages', async () => {
    const verifier = await loadStepVerifier();

    // C# tautological stubs vs real assertions
    const csParsed = verifier.parsePolyglotStepDefinitions(
      [
        '[Given(@"^stub arrow$")]',
        'public static void Step1() => Assert.True(true);',
        '[When(@"^stub block$")]',
        'public void Step2() { Assert.IsTrue(true); }',
        '[Then(@"^stub equal$")]',
        'public void Step3() { Assert.Equal(true, true); }',
        '[Then(@"^stub nunit$")]',
        'public void Step4() { Assert.That(true, Is.True); }',
        '[Then(@"^real check$")]',
        'public void Step5() { Assert.True(response.IsSuccessStatusCode); }',
      ].join('\n'),
      'csharp'
    );
    expect(csParsed.map((s) => s.isPending)).toEqual([true, true, true, true, false]);

    // TypeScript tautological stubs vs real assertions
    const tsParsed = verifier.parsePolyglotStepDefinitions(
      [
        'registry.given("ts expect true", () => { expect(true).toBe(true); });',
        'registry.when("ts assert ok", () => { assert.ok(true); });',
        'registry.then("ts assert strictEqual", () => { assert.strictEqual(true, true); });',
        'registry.then("ts real", () => { expect(result.ok).toBe(true); });',
      ].join('\n'),
      'typescript'
    );
    expect(tsParsed.map((s) => s.isPending)).toEqual([true, true, true, false]);

    // Python tautological stubs vs real assertions
    const pyParsed = verifier.parsePolyglotStepDefinitions(
      [
        '@given("py assert true")',
        'def step_a(ctx):',
        '    assert True',
        '@when("py assert 1 eq 1")',
        'def step_b(ctx):',
        '    assert 1 == 1',
        '@then("py real")',
        'def step_c(ctx):',
        '    assert ctx.ok is True',
      ].join('\n'),
      'python'
    );
    expect(pyParsed.map((s) => s.isPending)).toEqual([true, true, false]);

    // Rust tautological stubs vs real assertions
    const rsParsed = verifier.parsePolyglotStepDefinitions(
      [
        '#[given("rs assert true")]',
        'fn step_a() { assert!(true); }',
        '#[when("rs assert eq")]',
        'fn step_b() { assert_eq!(true, true); }',
        '#[then("rs real")]',
        'fn step_c() { assert!(result.is_ok()); }',
      ].join('\n'),
      'rust'
    );
    expect(rsParsed.map((s) => s.isPending)).toEqual([true, true, false]);

    // Go tautological stubs vs real assertions
    const goParsed = verifier.parsePolyglotStepDefinitions(
      [
        'ctx.Step(`^go assert true$`, func() error { assert.True(t, true); return nil })',
        'ctx.Step(`^go real$`, func() error { if !ok { return fmt.Errorf("failed") }; return nil })',
      ].join('\n'),
      'go'
    );
    expect(goParsed.map((s) => s.isPending)).toEqual([true, false]);

    // Direct helper coverage for quality-gate unit-test mapping
    expect((verifier as unknown as { isTautologicalBody: (b: string, l: string) => boolean }).isTautologicalBody('Assert.True(true);', 'csharp')).toBe(true);
    expect((verifier as unknown as { isTautologicalBody: (b: string, l: string) => boolean }).isTautologicalBody('Assert.True(ok);', 'csharp')).toBe(false);
  });
});
