// Architecture Verification: CMP-095-OUTPUT-TOKEN-OPTIMIZATION
/**
 * Cites: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001, SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION, SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
 * Tag: @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001 @CHG-095-OUTPUT-TOKEN-OPTIMIZATION @automated @regression
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import * as core from '../src/index.js';
import {
  checkEvidenceResultsAndCompleteness,
  isEvidenceOnlyFollowupCommit,
  loadValidatedEvidenceJson,
} from '../src/pdac/validators-citations-evidence.js';
import {
  LIFECYCLE_SKILL_TEMPLATES,
  SPECIALIZED_AGENT_TEMPLATES,
  STARTER_ANTIGRAVITY_CODE_RULES,
  STARTER_ANTIGRAVITY_SPECS_RULES,
  STARTER_ANTIGRAVITY_TESTING_RULES,
  STARTER_CURSOR_QUALITY_RULES,
  STARTER_CURSOR_TESTING_RULES,
  createDefaultQualityPolicy,
  renderAntigravityAgentFile,
  renderClaudeAgentFile,
  renderCopilotAgentFile,
  renderCursorAgentFile,
  scaffoldSddChange,
  verifyQualityGate,
  type QualityGateResult,
} from '../src/index.js';
import { buildSpecHeader } from '../src/adapters/sdd/scaffold.js';
import {
  buildTargetedFailureResult,
  checkSupportedTargetFile,
  collectValidatedTargetFiles,
  evaluateFullQualityGate,
  evaluateFullWorkspaceFiles,
  evaluateResolvedTargetFiles,
  evaluateTargetedQualityGate,
  finalizeFullQualityBaseline,
  hasUnsafeTargetPathSyntax,
  normalizeTargetFileEntries,
  resolveRealTargetFile,
  resolveTargetedQualityFiles,
  validateSingleTargetedFile,
} from '../src/verifiers/quality-gate.js';

const ROOT_DIR = path.resolve(__dirname, '../../..');

type ResolveTargetedQualityFilesFn = (
  rootDir: string,
  files: string[],
  supportedExtensions: readonly string[]
) => { resolvedFiles: string[]; errors: string[] };

const tempDirs: string[] = [];

function createTempWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-095-core-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'src', 'valid.ts'),
    'export function add(a: number, b: number): number {\n  return a + b;\n}\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'second.ts'),
    'export function sub(a: number, b: number): number {\n  return a - b;\n}\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'unrelated-complex.ts'),
    'export function complex(n: number): number {\n' +
      '  if (n === 1) return 1;\n  if (n === 2) return 2;\n  if (n === 3) return 3;\n' +
      '  if (n === 4) return 4;\n  if (n === 5) return 5;\n  if (n === 6) return 6;\n' +
      '  if (n === 7) return 7;\n  if (n === 8) return 8;\n  if (n === 9) return 9;\n' +
      '  if (n === 10) return 10;\n  if (n === 11) return 11;\n  return 0;\n}\n',
    'utf-8'
  );
  fs.writeFileSync(path.join(dir, 'README.md'), '# Sample\n', 'utf-8');
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('CHG-095 TSK-095-01: Rules, Multi-IDE Templates, Surgical Edits & Compact Audits', () => {
  it.each([
    {
      label: '.agent/rules/ai-sdlc-testing.md',
      content: () => fs.readFileSync(path.join(ROOT_DIR, '.agent/rules/ai-sdlc-testing.md'), 'utf-8'),
    },
    {
      label: '.cursor/rules/ai-sdlc-testing.mdc',
      content: () => fs.readFileSync(path.join(ROOT_DIR, '.cursor/rules/ai-sdlc-testing.mdc'), 'utf-8'),
    },
    { label: 'STARTER_ANTIGRAVITY_TESTING_RULES', content: () => STARTER_ANTIGRAVITY_TESTING_RULES },
    { label: 'STARTER_CURSOR_TESTING_RULES', content: () => STARTER_CURSOR_TESTING_RULES },
  ])('$label enforces QA/Dev test boundary and parameterized test matrices', ({ content }) => {
    const text = content();
    expect(text).toMatch(/it\.each|test\.each|\[Theory\]|pytest\.mark\.parametrize/);
    expect(text).toMatch(/require_function_unit_tests|non-overlapping|ownership/i);
    expect(text).toMatch(/aisdlc gherkin extract/);
    expect(text).toMatch(/aisdlc gherkin scaffold/);
  });

  it('deduplicates agent-developer directives and mandates surgical edit_file + targeted quality gate', () => {
    const devTemplate = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-developer');
    expect(devTemplate).toBeDefined();
    const rendered = [
      renderAntigravityAgentFile(devTemplate!),
      renderClaudeAgentFile(devTemplate!),
      renderCopilotAgentFile(devTemplate!),
      renderCursorAgentFile(devTemplate!),
      fs.readFileSync(path.join(ROOT_DIR, '.agent/agents/agent-developer.md'), 'utf-8'),
    ];
    for (const doc of rendered) {
      expect(doc).toMatch(/edit_file/);
      expect(doc).toMatch(/aisdlc verify quality --files/);
      // No duplicated 5-step Hexagonal or Quality Gate headings
      const hexMatches = doc.match(/Hexagonal/gi) ?? [];
      expect(hexMatches.length).toBeLessThanOrEqual(3);
    }

    expect(STARTER_ANTIGRAVITY_CODE_RULES).toMatch(/edit_file/);
    expect(STARTER_ANTIGRAVITY_CODE_RULES).toMatch(/aisdlc verify quality --files/);
    expect(STARTER_CURSOR_QUALITY_RULES).toMatch(/aisdlc verify quality --files/);
    expect(fs.readFileSync(path.join(ROOT_DIR, '.agent/rules/ai-sdlc-code.md'), 'utf-8')).toMatch(
      /edit_file/
    );
  });

  it.each(['agent-auditor', 'agent-adversary'])(
    '%s template and .agent/agents file mandate compact tabular audit findings',
    (agentName) => {
      const tpl = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === agentName);
      expect(tpl).toBeDefined();
      const diskContent = fs.readFileSync(
        path.join(ROOT_DIR, `.agent/agents/${agentName}.md`),
        'utf-8'
      );
      for (const text of [tpl!.body, diskContent]) {
        expect(text).toMatch(/tabular|markdown table/i);
        expect(text).toMatch(/Severity/i);
        expect(text).toMatch(/Location|Artifact/i);
      }
    }
  );

  it('aisdlc-increment skill mandates deterministic CLI offload and targeted quality checks', () => {
    const skill = LIFECYCLE_SKILL_TEMPLATES.find((s) => s.id === 'aisdlc-increment');
    expect(skill).toBeDefined();
    const diskSkill = fs.readFileSync(
      path.join(ROOT_DIR, '.agent/skills/aisdlc-increment/SKILL.md'),
      'utf-8'
    );
    for (const text of [skill!.body, diskSkill]) {
      expect(text).toMatch(/aisdlc verify quality --files/);
      expect(text).toMatch(/aisdlc gherkin extract/);
    }
  });
});

describe('CHG-095 TSK-095-02: Lean SDD Templates & Deterministic scaffoldSddChange Pre-Fill', () => {
  it('design.template.md and ai-sdlc-specs.md forbid full implementation code blocks and document patch sizing <= 2 files', () => {
    const designTpl = fs.readFileSync(
      path.join(ROOT_DIR, 'templates/sdd/design.template.md'),
      'utf-8'
    );
    const specsRule = fs.readFileSync(path.join(ROOT_DIR, '.agent/rules/ai-sdlc-specs.md'), 'utf-8');
    expect(designTpl).toMatch(/forbid|no full implementation|contract-only/i);
    expect(specsRule).toMatch(/forbid|no full implementation|contract-only/i);
    expect(specsRule).toMatch(/patch/i);
    expect(specsRule).toMatch(/<=?\s*2\s*files|at most 2 files/i);
    expect(STARTER_ANTIGRAVITY_SPECS_RULES).toMatch(/patch/i);
  });

  it('scaffoldSddChange deterministically pre-populates compact citation-based SDD skeletons without code blocks in design.md', () => {
    const tmpDir = createTempWorkspace();
    fs.mkdirSync(path.join(tmpDir, 'specs', 'product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs', 'product', 'uc-001-lean.md'),
      '---\nid: UC-001-LEAN\ntype: use-case\ntitle: Lean UC\nstatus: draft\n---\n\n## Summary\nLean UC prose.\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'specs', 'product', 'fr-001-lean-001.md'),
      '---\nid: FR-001-LEAN-001\ntype: functional-requirement\ntitle: Lean FR\nstatus: draft\nderived-from:\n  - UC-001-LEAN\n---\n\n## Requirement\nLong normative prose that must NOT be duplicated.\n',
      'utf-8'
    );

    const res = scaffoldSddChange({
      rootDir: tmpDir,
      name: 'Lean Skeleton Test',
      from: ['FR-001-LEAN-001'],
      profile: 'minor',
    });

    const designContent = fs.readFileSync(path.join(res.changeDir, 'design.md'), 'utf-8');
    const specContent = fs.readFileSync(path.join(res.changeDir, 'spec.md'), 'utf-8');
    expect(specContent).toContain('FR-001-LEAN-001');
    expect(specContent).not.toContain('Long normative prose that must NOT be duplicated.');
    expect(designContent).toMatch(/forbid|no full implementation|contract-only/i);
  });
});

describe('CHG-095 TSK-095-03: Targeted Quality Gate & Workspace Confinement', () => {
  it('exports resolveTargetedQualityFiles from @aisdlc/core', () => {
    const fn = (core as Record<string, unknown>).resolveTargetedQualityFiles;
    expect(typeof fn).toBe('function');
  });

  it.each([
    { label: '@nominal single valid file', files: ['src/valid.ts'], expectedCount: 1 },
    {
      label: '@boundary two valid files (patch <= 2)',
      files: ['src/valid.ts', 'src/second.ts'],
      expectedCount: 2,
    },
    {
      label: '@boundary comma-separated + deduplicated paths',
      files: ['src/valid.ts, src/second.ts', 'src/valid.ts'],
      expectedCount: 2,
    },
  ])('$label analyzes only supplied files and passes', ({ files, expectedCount }) => {
    const tmpDir = createTempWorkspace();
    const res = verifyQualityGate({
      rootDir: tmpDir,
      files,
    } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
      targetErrors?: string[];
    };

    expect(res.success).toBe(true);
    expect(res.totalFiles).toBe(expectedCount);
    expect(res.targetErrors ?? []).toEqual([]);
    // Unrelated complex file in src/ must NOT be scanned
    expect(res.violations).toEqual([]);
  });

  it.each([
    { label: '@invalid empty array', files: [] as string[], code: 'TARGET_FILES_EMPTY' },
    { label: '@invalid whitespace/comma only', files: ['', ' , '], code: 'TARGET_FILES_EMPTY' },
    { label: '@security path traversal ../', files: ['../outside.ts'], code: 'PATH_OUTSIDE_WORKSPACE' },
    { label: '@security UNC backslash path', files: ['\\\\server\\share\\file.ts'], code: 'PATH_OUTSIDE_WORKSPACE' },
    { label: '@security UNC forward-slash path', files: ['//server/share/file.ts'], code: 'PATH_OUTSIDE_WORKSPACE' },
    { label: '@security cross-drive path', files: ['D:foo.ts'], code: 'PATH_OUTSIDE_WORKSPACE' },
    { label: '@security null byte injection', files: ['src/valid\0.ts'], code: 'PATH_OUTSIDE_WORKSPACE' },
    { label: '@invalid missing file', files: ['src/missing.ts'], code: 'TARGET_FILE_NOT_FOUND' },
    { label: '@invalid directory target', files: ['src'], code: 'TARGET_NOT_A_FILE' },
    { label: '@invalid unsupported extension', files: ['README.md'], code: 'TARGET_FILE_UNSUPPORTED' },
  ])('$label fails closed with $code without scanning unrelated files', ({ files, code }) => {
    const tmpDir = createTempWorkspace();
    const fn = (core as Record<string, unknown>).resolveTargetedQualityFiles as
      | ResolveTargetedQualityFilesFn
      | undefined;
    expect(typeof fn).toBe('function');

    const resolved = fn!(tmpDir, files, ['.ts', '.tsx', '.js']);
    expect(resolved.resolvedFiles).toEqual([]);
    expect(resolved.errors.some((e) => e.includes(code))).toBe(true);

    const gateRes = verifyQualityGate({
      rootDir: tmpDir,
      files,
    } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
      targetErrors?: string[];
    };
    expect(gateRes.success).toBe(false);
    expect(gateRes.totalFiles).toBe(0);
    expect((gateRes.targetErrors ?? []).some((e) => e.includes(code))).toBe(true);
  });

  it('@security rejects symlink escape outside workspace root with PATH_OUTSIDE_WORKSPACE', () => {
    const tmpDir = createTempWorkspace();
    const outsideDir = createTempWorkspace();
    const outsideFile = path.join(outsideDir, 'secret.ts');
    fs.writeFileSync(outsideFile, 'export const x = 1;\n', 'utf-8');

    const symlinkPath = path.join(tmpDir, 'src', 'escape.ts');
    try {
      fs.symlinkSync(outsideFile, symlinkPath);
    } catch {
      // On Windows without Developer Mode / admin privileges, file symlinks may require elevation;
      // junction on directory is always permitted unprivileged.
      fs.symlinkSync(outsideDir, path.join(tmpDir, 'src', 'escape-dir'), 'junction');
      const gateRes = verifyQualityGate({
        rootDir: tmpDir,
        files: ['src/escape-dir/secret.ts'],
      } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
        targetErrors?: string[];
      };
      expect(gateRes.success).toBe(false);
      expect((gateRes.targetErrors ?? []).some((e) => e.includes('PATH_OUTSIDE_WORKSPACE'))).toBe(
        true
      );
      return;
    }

    const gateRes = verifyQualityGate({
      rootDir: tmpDir,
      files: ['src/escape.ts'],
    } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
      targetErrors?: string[];
    };
    expect(gateRes.success).toBe(false);
    expect((gateRes.targetErrors ?? []).some((e) => e.includes('PATH_OUTSIDE_WORKSPACE'))).toBe(
      true
    );
  });

  it('@security forbids combining files with updateBaseline and performs zero writes to quality-baseline.json', () => {
    const tmpDir = createTempWorkspace();
    const baselinePath = path.join(tmpDir, 'quality-baseline.json');
    const originalBaseline = JSON.stringify({ version: '1.0.0', violations: [] });
    fs.writeFileSync(baselinePath, originalBaseline, 'utf-8');

    const gateRes = verifyQualityGate({
      rootDir: tmpDir,
      files: ['src/valid.ts'],
      updateBaseline: true,
      baselinePath,
    } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
      targetErrors?: string[];
    };

    expect(gateRes.success).toBe(false);
    expect(gateRes.totalFiles).toBe(0);
    expect(
      (gateRes.targetErrors ?? []).some((e) => e.includes('TARGETED_BASELINE_UPDATE_FORBIDDEN'))
    ).toBe(true);
    expect(fs.readFileSync(baselinePath, 'utf-8')).toBe(originalBaseline);
  });

  it('@invalid targetErrors > 0 forces success: false even when enforceMode is PERMISSIVE', () => {
    const tmpDir = createTempWorkspace();
    const policyPath = path.join(tmpDir, 'quality-policy.yaml');
    fs.writeFileSync(
      policyPath,
      'enforce_mode: PERMISSIVE\ntarget_directories:\n  - src\nsupported_extensions:\n  - .ts\n',
      'utf-8'
    );

    const gateRes = verifyQualityGate({
      rootDir: tmpDir,
      policyPath,
      thresholds: { enforce_mode: 'PERMISSIVE' },
      files: ['src/missing.ts'],
    });

    expect(gateRes.success).toBe(false);
    expect((gateRes.targetErrors ?? []).some((e) => e.includes('TARGET_FILE_NOT_FOUND'))).toBe(
      true
    );
  });

  it('directly covers buildSpecHeader and all targeted/full quality-gate helpers (including WORKSPACE_ROOT_NOT_FOUND)', () => {
    const header = buildSpecHeader('CHG-095', 'minor', '  - id: FR-095-001');
    expect(header).toContain('id: SPEC-CHG-095');
    expect(header).toContain('citations:');

    expect(normalizeTargetFileEntries([' src/a.ts, src/b.ts ', ''])).toEqual(['src/a.ts', 'src/b.ts']);
    expect(hasUnsafeTargetPathSyntax('\\\\server\\share\\x.ts')).toBe(true);
    expect(hasUnsafeTargetPathSyntax('src/valid.ts')).toBe(false);

    const missingRootRes = resolveTargetedQualityFiles(
      path.join(os.tmpdir(), 'chg-095-nonexistent-root-xyz'),
      ['src/valid.ts'],
      ['.ts']
    );
    expect(missingRootRes.resolvedFiles).toEqual([]);
    expect(missingRootRes.errors.some((e) => e.includes('WORKSPACE_ROOT_NOT_FOUND'))).toBe(true);

    const tmpDir = createTempWorkspace();
    const realRoot = fs.realpathSync(tmpDir);
    const validAbs = path.join(realRoot, 'src', 'valid.ts');
    const policy = createDefaultQualityPolicy();

    expect(resolveRealTargetFile(validAbs, 'src/valid.ts', realRoot).filePath).toBe(validAbs);
    expect(checkSupportedTargetFile(validAbs, 'src/valid.ts', ['.ts']).filePath).toBe(validAbs);
    expect(validateSingleTargetedFile('src/valid.ts', realRoot, ['.ts']).filePath).toBe(validAbs);
    expect(collectValidatedTargetFiles(['src/valid.ts'], realRoot, ['.ts']).resolvedFiles).toEqual([
      validAbs,
    ]);

    const failRes = buildTargetedFailureResult(policy, ['TARGET_FILE_NOT_FOUND: x']);
    expect(failRes.success).toBe(false);
    expect(failRes.violations).toEqual([]);

    const evalTargets = evaluateResolvedTargetFiles([validAbs], tmpDir, policy);
    expect(evalTargets.parseErrors).toEqual([]);
    expect(evalTargets.results.length).toBeGreaterThan(0);

    const targetedGate = evaluateTargetedQualityGate(tmpDir, policy, {
      rootDir: tmpDir,
      files: ['src/valid.ts'],
    });
    expect(targetedGate.success).toBe(true);

    const fullFiles = evaluateFullWorkspaceFiles(tmpDir, policy);
    expect(fullFiles.totalFiles).toBeGreaterThanOrEqual(2);

    const finalized = finalizeFullQualityBaseline(
      tmpDir,
      policy,
      { rootDir: tmpDir },
      evalTargets.results,
      1,
      [],
      [],
      []
    );
    expect(finalized.totalFiles).toBe(1);

    const fullGate = evaluateFullQualityGate(tmpDir, policy, { rootDir: tmpDir });
    expect(fullGate.totalFiles).toBeGreaterThanOrEqual(2);
    expect(isEvidenceOnlyFollowupCommit(tmpDir, 'reports/verification-evidence.json', '')).toBe(false);
    expect(loadValidatedEvidenceJson(tmpDir, 'reports/missing.json', 'reports/missing.json', {} as never).diagnostics.length).toBeGreaterThan(0);
    expect(checkEvidenceResultsAndCompleteness(tmpDir, 'reports/verification-evidence.json', { results: [] }, new Map())).toEqual([]);
  });
});
