/**
 * Direct unit tests for CHG-096 internal helper functions.
 * Satisfies FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001.
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  collectJacocoLineTags,
  collectJacocoSourcefileLines,
  findNextTagStart,
  isTagNameBoundary,
  isValidGoRange,
  mergeCandidateCoveredLines,
  mergeCoveredLines,
  readXmlStringAttr,
  scanXmlBlocks,
} from '../src/verifiers/coverage-normalizer.js';
import {
  analyzePolyglotBody,
  computePolyglotLines,
  extractModifierPrefix,
} from '../src/verifiers/ast/polyglot-scanner.js';
import {
  createTempSourceFile,
  getSharedProject,
  resolveTsFunctionVisibility,
} from '../src/verifiers/ast/typescript-ast.js';
import {
  applyIndirectCoverageScope,
  createDefaultQualityPolicy,
  isFunctionSatisfiedByTests,
  isIndirectCoverageAllowed,
  preSanitizeTestFile,
} from '../src/verifiers/quality-gate.js';
import type { AnalysisResult } from '../src/types/index.js';
import { Node } from 'ts-morph';

describe('CHG-096 helper unit tests', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg096-helpers-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('mergeCoveredLines unions line sets across files', () => {
    const target = new Map<string, Set<number>>([['a.ts', new Set([1, 2])]]);
    const source = new Map<string, Set<number>>([
      ['a.ts', new Set([2, 3])],
      ['b.ts', new Set([10])],
    ]);
    mergeCoveredLines(target, source);
    expect(Array.from(target.get('a.ts') ?? []).sort((a, b) => a - b)).toEqual([1, 2, 3]);
    expect(Array.from(target.get('b.ts') ?? [])).toEqual([10]);
  });

  it('readXmlStringAttr supports double quotes, single quotes, and missing attributes', () => {
    expect(readXmlStringAttr('<package name="com/example">', 'name')).toBe('com/example');
    expect(readXmlStringAttr("<sourcefile name='Calc.java'>", 'name')).toBe('Calc.java');
    expect(readXmlStringAttr('<sourcefile>', 'name')).toBeUndefined();
  });

  it('isTagNameBoundary distinguishes tag boundaries from prefixes', () => {
    expect(isTagNameBoundary(' ')).toBe(true);
    expect(isTagNameBoundary('>')).toBe(true);
    expect(isTagNameBoundary('/')).toBe(true);
    expect(isTagNameBoundary('s')).toBe(false);
  });

  it('findNextTagStart skips prefix-collisions such as <packages>', () => {
    const xml = '<packages><package name="a"/></packages>';
    expect(findNextTagStart(xml, '<package', 0)).toBe(10);
    expect(findNextTagStart(xml, '<missing', 0)).toBe(-1);
  });

  it('scanXmlBlocks extracts matching blocks and skips self-closing tags', () => {
    const xml = '<package name="empty"/><package name="real"><sourcefile name="A.java"/></package>';
    const blocks = scanXmlBlocks(xml, 'package');
    expect(blocks).toHaveLength(1);
    expect(blocks[0].openTag).toBe('<package name="real">');
  });

  it('collectJacocoLineTags and collectJacocoSourcefileLines record ci > 0 lines', () => {
    const map = new Map<string, Set<number>>();
    collectJacocoLineTags('<line nr="4" ci="2"/><line nr="5" ci="0"/>', 'pkg/a.java', map);
    expect(Array.from(map.get('pkg/a.java') ?? [])).toEqual([4]);

    const pkgMap = new Map<string, Set<number>>();
    collectJacocoSourcefileLines(
      'com/app',
      '<sourcefile name="Main.java"><line nr="9" ci="1"/></sourcefile>',
      pkgMap
    );
    expect(Array.from(pkgMap.get('com/app/main.java') ?? [])).toEqual([9]);
  });

  it('isValidGoRange enforces integer, order, positive, and span bounds', () => {
    expect(isValidGoRange(1, 10, 1)).toBe(true);
    expect(isValidGoRange(0, 10, 1)).toBe(false);
    expect(isValidGoRange(10, 5, 1)).toBe(false);
    expect(isValidGoRange(1, 100_000, 1)).toBe(false);
    expect(isValidGoRange(Number.NaN, 2, 1)).toBe(false);
  });

  it('mergeCandidateCoveredLines merges readable candidates and ignores missing ones', () => {
    const file = path.join(tempDir, 'lcov.info');
    fs.writeFileSync(file, 'SF:src/a.ts\nDA:3,1\nend_of_record\n', 'utf-8');
    const target = new Map<string, Set<number>>();
    mergeCandidateCoveredLines(
      tempDir,
      fs.realpathSync(tempDir),
      ['missing.info', 'lcov.info'],
      () => new Map([['src/a.ts', new Set([3])]]),
      target
    );
    expect(Array.from(target.get('src/a.ts') ?? [])).toEqual([3]);
  });

  it('computePolyglotLines and analyzePolyglotBody compute exact line ranges and metrics', () => {
    expect(computePolyglotLines(9, 12, 4)).toEqual({ line: 10, endLine: 13 });
    expect(computePolyglotLines(undefined, undefined, 3)).toEqual({ line: 1, endLine: 3 });

    const metrics = analyzePolyglotBody('def run(x):\n    return x + 1', '.py');
    expect(metrics.loc).toBe(2);
    expect(metrics.cyclomatic).toBe(1);
    expect(metrics.maintainability).toBeGreaterThan(50);
  });

  it('extractModifierPrefix strips comments, attributes, and parameter list', () => {
    expect(extractModifierPrefix('[Obsolete("internal")] public void Exec(InternalDto internal)')).toBe(
      'public void Exec'
    );
    expect(extractModifierPrefix('/* private */ @Deprecated public void run()')).toBe('public void run');
  });

  it('resolveTsFunctionVisibility classifies exported and local functions directly', () => {
    const project = getSharedProject();
    const sf = createTempSourceFile(project, 'export function pub() {} function priv() {}', 'sample.ts');
    try {
      const exportedNodes = new Set<Node>(Array.from(sf.getExportedDeclarations().values()).flat());
      const fns = sf.getFunctions();
      expect(resolveTsFunctionVisibility(fns[0], exportedNodes)).toBe('public');
      expect(resolveTsFunctionVisibility(fns[1], exportedNodes)).toBe('non-public');
    } finally {
      sf.forget();
    }
  });

  it('applyIndirectCoverageScope validates enum values and fails closed', () => {
    const policy = createDefaultQualityPolicy();
    applyIndirectCoverageScope(policy, 'all');
    expect(policy.indirect_coverage_scope).toBe('all');
    applyIndirectCoverageScope(policy, undefined);
    expect(policy.indirect_coverage_scope).toBe('all');
    expect(() => applyIndirectCoverageScope(policy, 'bad')).toThrow(/Fail-Closed/i);
  });

  it('isIndirectCoverageAllowed and isFunctionSatisfiedByTests enforce scope and direct refs', () => {
    const base: AnalysisResult = {
      functionName: 'helper',
      filePath: 'src/a.ts',
      relPath: 'src/a.ts',
      line: 1,
      endLine: 4,
      loc: 4,
      cyclomatic: 1,
      cognitive: 0,
      maintainability: 90,
      codeSmells: [],
      status: 'PASS',
      violations: [],
      visibility: 'non-public',
    };
    const pub: AnalysisResult = { ...base, visibility: 'public' };
    const undef: AnalysisResult = { ...base, visibility: undefined };
    expect(isIndirectCoverageAllowed(base, 'non-public')).toBe(true);
    expect(isIndirectCoverageAllowed(pub, 'non-public')).toBe(false);
    expect(isIndirectCoverageAllowed(undef, 'non-public')).toBe(false);
    expect(isIndirectCoverageAllowed(pub, 'all')).toBe(true);
    expect(isIndirectCoverageAllowed(base, 'none')).toBe(false);

    const cov = new Map<string, Set<number>>([['src/a.ts', new Set([2])]]);
    const noTests = [preSanitizeTestFile('')];
    const directRef = [preSanitizeTestFile('expect(helper()).toBe(1);')];
    expect(isFunctionSatisfiedByTests(base, 'helper', 'non-public', cov, noTests)).toBe(true);
    expect(isFunctionSatisfiedByTests(pub, 'helper', 'non-public', cov, noTests)).toBe(false);
    expect(isFunctionSatisfiedByTests(pub, 'helper', 'non-public', cov, directRef)).toBe(true);
  });
});
