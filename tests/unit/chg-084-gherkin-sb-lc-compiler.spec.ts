/**
 * AI-SDLC: CHG-084 RED Test Suite — Deterministic SB/LC Gherkin Compiler & Polyglot Scaffolding
 * Cites: TSK-084-01, FR-084-01-SB-LC-GHERKIN-COMPILER, SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING, PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
 * Tag: @FR-084-01-SB-LC-GHERKIN-COMPILER @SEC-REQ-084-01 @PRIV-REQ-084-01 @CHG-084
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseTableRowCells } from '../../packages/core/src/verifiers/bdd-runner.js';
import {
  checkGherkinInSync,
  extractGherkinFeatures,
} from '../../packages/core/src/verifiers/gherkin.js';
import { scaffoldGherkinSteps } from '../../packages/core/src/verifiers/gherkin-scaffold.js';
import * as polyglotRegistry from '../../packages/core/src/verifiers/polyglot-registry.js';

interface CompilerModule {
  compileStructuredBehaviourFeature: (input: {
    id: string;
    title: string;
    language?: 'en' | 'es';
    body?: string;
    illustrates?: string[];
    given?: string[];
    when: string;
    then: string[];
    sourceRelPath?: string;
  }) => {
    id: string;
    sourceKind: 'structured-behaviour';
    language: 'en' | 'es';
    content: string;
    scenarioCount: number;
  };
  computeLifecycleSneakPaths: (input: {
    states: Array<{ id: string; terminal?: boolean }>;
    transitions: Array<{ from: string[]; trigger: string; to: string }>;
  }) => Array<{ state: string; trigger: string }>;
  compileLifecycleSneakPathFeature: (input: {
    id: string;
    title: string;
    status: string;
    language?: 'en' | 'es';
    body?: string;
    states: Array<{ id: string; terminal?: boolean }>;
    transitions: Array<{ from: string[]; trigger: string; to: string }>;
    sourceRelPath?: string;
  }) => {
    id: string;
    sourceKind: 'domain-lifecycle';
    language: 'en' | 'es';
    content: string;
    scenarioCount: number;
  } | null;
  assertConfinedOutputPath: (rootDir: string, candidatePath: string) => string;
  sanitizeGherkinLine: (value: string) => string;
  escapeGherkinTableCell: (value: string) => string;
}

async function loadCompilerModule(): Promise<CompilerModule> {
  const modPath = '../../packages/core/src/verifiers/gherkin-compiler.js';
  const mod = (await import(modPath)) as Partial<CompilerModule>;
  expect(mod.compileStructuredBehaviourFeature, 'compileStructuredBehaviourFeature must be exported').toBeTypeOf('function');
  expect(mod.computeLifecycleSneakPaths, 'computeLifecycleSneakPaths must be exported').toBeTypeOf('function');
  expect(mod.compileLifecycleSneakPathFeature, 'compileLifecycleSneakPathFeature must be exported').toBeTypeOf('function');
  expect(mod.assertConfinedOutputPath, 'assertConfinedOutputPath must be exported').toBeTypeOf('function');
  expect(mod.sanitizeGherkinLine, 'sanitizeGherkinLine must be exported').toBeTypeOf('function');
  expect(mod.escapeGherkinTableCell, 'escapeGherkinTableCell must be exported').toBeTypeOf('function');
  return mod as CompilerModule;
}

describe('@FR-084-01 @TSK-084-01: Deterministic SB-* & Active LC-* Gherkin Compiler', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg084-compiler-'));
  });

  afterEach(() => {
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('compiles English SB-* deterministically with # language: en, Given/When/Then/And, and byte-identical LF output', async () => {
    const compiler = await loadCompilerModule();
    const input = {
      id: 'SB-084-01-SAMPLE',
      title: 'Sample English Behaviour',
      body: '## Intent\nValidate deterministic compilation.\n## Boundaries\nOnly LF.\n',
      illustrates: ['FR-084-01-SB-LC-GHERKIN-COMPILER'],
      given: ['a valid workspace', 'an active structured behaviour'],
      when: 'the compiler runs',
      then: ['a deterministic feature is emitted', 'line endings are LF'],
      sourceRelPath: 'specs/product/behaviours/SB-084-01-SAMPLE.md',
    };

    const first = compiler.compileStructuredBehaviourFeature(input);
    const second = compiler.compileStructuredBehaviourFeature(input);

    expect(first.language).toBe('en');
    expect(first.content).toBe(second.content);
    expect(first.content).not.toContain('\r\n');
    expect(first.content.startsWith('# language: en\n')).toBe(true);
    expect(first.content).toContain('@SB-084-01-SAMPLE @automated @regression @FR-084-01-SB-LC-GHERKIN-COMPILER');
    expect(first.content).toContain('Feature: Sample English Behaviour');
    expect(first.content).toContain('Given a valid workspace');
    expect(first.content).toContain('And an active structured behaviour');
    expect(first.content).toContain('When the compiler runs');
    expect(first.content).toContain('Then a deterministic feature is emitted');
    expect(first.content).toContain('And line endings are LF');
  });

  it('compiles Spanish SB-* with # language: es and omits Given/Dado cleanly when given is absent or empty', async () => {
    const compiler = await loadCompilerModule();
    const compiled = compiler.compileStructuredBehaviourFeature({
      id: 'SB-084-02-ES',
      title: 'Comportamiento en Español',
      body: '## Intención\nValidar salida en español.\n## Límites\nSin precondición.\n',
      illustrates: ['FR-084-01-SB-LC-GHERKIN-COMPILER'],
      given: [],
      when: 'se ejecuta el compilador',
      then: ['el resultado usa Dado/Cuando/Entonces en español'],
      sourceRelPath: 'specs/product/behaviours/SB-084-02-ES.md',
    });

    expect(compiled.language).toBe('es');
    expect(compiled.content.startsWith('# language: es\n')).toBe(true);
    expect(compiled.content).toContain('Característica: Comportamiento en Español');
    expect(compiled.content).toContain('Escenario:');
    expect(compiled.content).not.toMatch(/^\s*(Given|Dado)\b/m);
    expect(compiled.content).toContain('Cuando se ejecuta el compilador');
    expect(compiled.content).toContain('Entonces el resultado usa Dado/Cuando/Entonces en español');
  });

  it('computes exact (nonTerminalStates x distinctTriggers) \\ declaredTransitions sneak paths for active LC-* and excludes draft or empty complements', async () => {
    const compiler = await loadCompilerModule();
    const states = [
      { id: 'PENDING', terminal: false },
      { id: 'ACTIVE', terminal: false },
      { id: 'ARCHIVED', terminal: true },
    ];
    const transitions = [
      { from: ['PENDING'], trigger: 'activate', to: 'ACTIVE' },
      { from: ['ACTIVE'], trigger: 'archive', to: 'ARCHIVED' },
    ];

    const sneakPaths = compiler.computeLifecycleSneakPaths({ states, transitions });
    expect(sneakPaths).toEqual([
      { state: 'ACTIVE', trigger: 'activate' },
      { state: 'PENDING', trigger: 'archive' },
    ]);

    const activeFeature = compiler.compileLifecycleSneakPathFeature({
      id: 'LC-084-SAMPLE',
      title: 'Sample Lifecycle',
      status: 'active',
      states,
      transitions,
      sourceRelPath: 'specs/product/lifecycles/LC-084-SAMPLE.md',
    });
    expect(activeFeature).not.toBeNull();
    expect(activeFeature!.content).toContain('@LC-084-SAMPLE @invalid @sneak-path');
    expect(activeFeature!.content).toContain('Scenario Outline:');
    expect(activeFeature!.content).toContain('| ACTIVE | activate |');
    expect(activeFeature!.content).toContain('| PENDING | archive |');

    const draftFeature = compiler.compileLifecycleSneakPathFeature({
      id: 'LC-084-DRAFT',
      title: 'Draft Lifecycle',
      status: 'draft',
      states,
      transitions,
    });
    expect(draftFeature).toBeNull();

    const fullCoverageFeature = compiler.compileLifecycleSneakPathFeature({
      id: 'LC-084-COMPLETE',
      title: 'Complete Lifecycle',
      status: 'active',
      states: [{ id: 'ONLY', terminal: false }],
      transitions: [{ from: ['ONLY'], trigger: 'step', to: 'ONLY' }],
    });
    expect(fullCoverageFeature).toBeNull();
  });

  it('sanitizes Gherkin newlines and Unicode line separators (\\u2028, \\u2029, \\u0085) and round-trips escaped pipe/backslash table cells', async () => {
    const compiler = await loadCompilerModule();
    const injected = 'step text\n  Scenario: Injected\r\n@evil\u2028line\u2029sep\u0085nel';
    const sanitized = compiler.sanitizeGherkinLine(injected);
    expect(sanitized).not.toMatch(/[\r\n\u2028\u2029\u0085]/);
    expect(sanitized).not.toContain('\n');

    const rawCell = 'A | B \\ C';
    const escapedCell = compiler.escapeGherkinTableCell(rawCell);
    expect(escapedCell).toBe('A \\| B \\\\ C');

    const roundTripped = parseTableRowCells(`| ${escapedCell} | trigger_x |`);
    expect(roundTripped).toEqual(['A | B \\ C', 'trigger_x']);
  });

  it('fails closed on path traversal, symlinks (ERR_SYMLINK_FORBIDDEN), and invalid tags without fail-open catch swallowing', async () => {
    const compiler = await loadCompilerModule();

    expect(() =>
      compiler.assertConfinedOutputPath(tmpDir, path.join(tmpDir, '..', 'escape.feature'))
    ).toThrow(/ERR_PATH_TRAVERSAL_DETECTED/);

    const featuresDir = path.join(tmpDir, 'tests', 'features');
    fs.mkdirSync(featuresDir, { recursive: true });
    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-outside-'));
    const symlinkPath = path.join(featuresDir, 'linked.feature');

    try {
      let symlinkCreated = false;
      try {
        fs.symlinkSync(path.join(outsideDir, 'evil.feature'), symlinkPath);
        symlinkCreated = true;
      } catch {
        // Windows unprivileged symlink fallback: test directory junction
        fs.symlinkSync(outsideDir, path.join(featuresDir, 'linked-dir'), 'junction');
      }

      const targetToCheck = symlinkCreated
        ? symlinkPath
        : path.join(featuresDir, 'linked-dir', 'evil.feature');

      expect(() => compiler.assertConfinedOutputPath(tmpDir, targetToCheck)).toThrow(
        /ERR_SYMLINK_FORBIDDEN/
      );
    } finally {
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }

    // Verify extractGherkinFeatures / checkGherkinInSync fail closed on invalid tags in SB-*
    const sbDir = path.join(tmpDir, 'specs', 'product', 'behaviours');
    fs.mkdirSync(sbDir, { recursive: true });
    fs.writeFileSync(
      path.join(sbDir, 'SB-084-BAD-TAG.md'),
      [
        '---',
        'id: SB-084-BAD-TAG',
        'type: structured-behaviour',
        'title: Bad Tag SB',
        'status: active',
        'illustrates:',
        '  - "BAD TAG WITH SPACES"',
        'when: something happens',
        'then:',
        '  - it fails closed',
        '---',
      ].join('\n'),
      'utf-8'
    );

    const extractRes = extractGherkinFeatures({ rootDir: tmpDir });
    expect(extractRes.success).toBe(false);

    const syncRes = checkGherkinInSync({ rootDir: tmpDir, featuresOnly: true });
    expect(syncRes.inSync).toBe(false);
  });

  it('emits zero OS home paths, emails, or environment secrets in compiled .feature headers', async () => {
    const compiler = await loadCompilerModule();
    const compiled = compiler.compileStructuredBehaviourFeature({
      id: 'SB-084-PRIV',
      title: 'Privacy Safe Header',
      when: 'the compiler emits a feature',
      then: ['no host paths or PII appear'],
      sourceRelPath: 'specs/product/behaviours/SB-084-PRIV.md',
    });

    const homeDir = os.homedir().replace(/\\/g, '/');
    expect(compiled.content).not.toContain(homeDir);
    expect(compiled.content).not.toContain(os.userInfo().username);
    expect(compiled.content).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    expect(compiled.content).toContain('specs/product/behaviours/SB-084-PRIV.md');
  });

  it('supports canonical aliases (typescript, python, rust, csharp) in polyglot-registry and scaffolds <state>/<trigger> across all 5 languages', () => {
    const resolver = (polyglotRegistry as Record<string, unknown>).resolvePolyglotLanguage as
      | ((lang: string) => { lang: string } | undefined)
      | undefined;

    expect(resolver, 'resolvePolyglotLanguage must resolve canonical aliases').toBeTypeOf('function');
    expect(resolver!('typescript')?.lang).toBe('ts');
    expect(resolver!('python')?.lang).toBe('py');
    expect(resolver!('rust')?.lang).toBe('rs');
    expect(resolver!('csharp')?.lang).toBe('cs');

    const featurePath = path.join(tmpDir, 'tests', 'features', 'lc-sample.feature');
    fs.mkdirSync(path.dirname(featurePath), { recursive: true });
    fs.writeFileSync(
      featurePath,
      [
        '# language: en',
        '@LC-SAMPLE @invalid @sneak-path',
        'Feature: Sample Lifecycle',
        '  Scenario Outline: Disallowed sneak-path transitions',
        '    Given the lifecycle is in state "<state>"',
        '    When trigger "<trigger>" is applied',
        '    Then the transition is rejected',
        '',
        '    Examples:',
        '      | state | trigger |',
        '      | ACTIVE | activate |',
      ].join('\n'),
      'utf-8'
    );

    for (const lang of ['ts', 'py', 'go', 'rs', 'cs'] as const) {
      const res = scaffoldGherkinSteps({
        rootDir: tmpDir,
        featurePath,
        lang,
        allowFallback: true,
      });
      expect(res.success).toBe(true);
      expect(res.content).toBeTruthy();
      expect(res.content).not.toContain('<state>');
      expect(res.content).not.toContain('<trigger>');
    }
  });

  it('rejects case-insensitive .GIT confinement bypass and absolute outside featurePath in scaffold', async () => {
    const compiler = await loadCompilerModule();
    expect(() => compiler.assertConfinedOutputPath(tmpDir, '.GIT/hooks/pre-commit')).toThrow(
      /ERR_PATH_TRAVERSAL_DETECTED/
    );

    const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-outside-feat-'));
    try {
      const outsideFeature = path.join(outsideDir, 'evil.feature');
      fs.writeFileSync(outsideFeature, 'Feature: Evil\n  Scenario: S\n    Given x\n', 'utf-8');
      const scaffoldRes = scaffoldGherkinSteps({
        rootDir: tmpDir,
        featurePath: outsideFeature,
        lang: 'ts',
        allowFallback: true,
      });
      expect(scaffoldRes.success).toBe(false);
      expect(scaffoldRes.errorCode).toBe('ERR_FEATURE_NOT_FOUND');
    } finally {
      fs.rmSync(outsideDir, { recursive: true, force: true });
    }
  });
});
