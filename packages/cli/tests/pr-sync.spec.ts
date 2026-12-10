/**
 * Cites: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE, LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
 * Tag: @FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001 @automated @regression
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  buildPrSyncOptions,
  emitFilePrSync,
  emitPrSyncOutput,
  emitStdinPrSync,
  reportPrSyncError,
  resolveTargetFileOption,
  runPrSync,
} from '../src/commands/pr.js';

const REPO_ROOT = path.resolve(__dirname, '../../../');
const TSX_CLI_PATH = path.join(REPO_ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const CLI_SRC_ENTRY = path.join(REPO_ROOT, 'packages', 'cli', 'src', 'index.ts');

function createActiveChangeFixture(rootDir: string): void {
  const changeDir = path.join(
    rootDir,
    'specs',
    'changes',
    'active',
    'chg-089-pr-lifecycle-handoff-template'
  );
  fs.mkdirSync(changeDir, { recursive: true });

  fs.writeFileSync(
    path.join(changeDir, 'handoff.yaml'),
    [
      'id: HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      'type: handoff',
      'title: Living PR Lifecycle Tracker',
      'changeId: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      'version: 1.0.0',
      'subgraph:',
      '  useCases:',
      '    - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      '  tasks:',
      '    - TSK-089-01',
      '    - TSK-089-02',
      '',
    ].join('\n'),
    'utf-8'
  );

  fs.writeFileSync(
    path.join(changeDir, 'spec.md'),
    [
      '---',
      'id: SPEC-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      'type: delivery-spec',
      'change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      'profile: minor',
      '---',
      '# Delivery Spec',
      '',
    ].join('\n'),
    'utf-8'
  );

  fs.writeFileSync(
    path.join(changeDir, 'tasks.md'),
    [
      '---',
      'id: TSK-PLAN-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      'type: task-plan',
      'change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
      'tasks:',
      '  - id: TSK-089-01',
      '    title: Core lifecycle reporter',
      '    status: COMPLETED',
      '  - id: TSK-089-02',
      '    title: CLI pr sync command',
      '    status: IN_PROGRESS',
      '---',
      '# Task Plan',
      '',
    ].join('\n'),
    'utf-8'
  );
}

describe('@aisdlc/cli aisdlc pr sync Command (CHG-089)', () => {
  let tmpDir: string;
  let logSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-cli-pr-sync-'));
    createActiveChangeFixture(tmpDir);
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // ignore cleanup errors
    }
  });

  it('prints marker-bounded lifecycle block to stdout by default', () => {
    const ok = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      phase: 'step-4',
    });

    expect(ok).toBe(true);
    const printed = logSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(printed).toContain('<!-- AI-SDLC-LIFECYCLE-START -->');
    expect(printed).toContain('<!-- AI-SDLC-LIFECYCLE-END -->');
    expect(printed).toContain('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
    expect(printed).toContain('TSK-089-02');
  });

  it('merges existing PR body non-destructively via --stdin while preserving Sections 1-8', () => {
    const existingPrBody = [
      '## 1. SDD Identification & Traceability',
      'Human-authored summary.',
      '',
      '<!-- AI-SDLC-LIFECYCLE-START -->',
      'Stale tracker',
      '<!-- AI-SDLC-LIFECYCLE-END -->',
      '',
      '## 8. Final Reviewer Sign-off',
      'Keep verbatim.',
      '',
    ].join('\n');

    const res = spawnSync(
      process.execPath,
      [
        TSX_CLI_PATH,
        CLI_SRC_ENTRY,
        'pr',
        'sync',
        '--stdin',
        '--root',
        tmpDir,
        '--branch',
        'feat/CHG-089-pr-lifecycle-handoff-template',
        '--phase',
        'step-5',
      ],
      {
        input: existingPrBody,
        encoding: 'utf-8',
      }
    );

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('## 1. SDD Identification & Traceability');
    expect(res.stdout).toContain('Human-authored summary.');
    expect(res.stdout).toContain('## 8. Final Reviewer Sign-off');
    expect(res.stdout).toContain('Keep verbatim.');
    expect(res.stdout).not.toContain('Stale tracker');
    expect(res.stdout).toContain('<!-- AI-SDLC-LIFECYCLE-START -->');
    expect(res.stdout).toContain('<!-- AI-SDLC-LIFECYCLE-END -->');
    expect(res.stdout).toContain('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
  });

  it('updates a target file in-place via --update-file and --file alias idempotently', () => {
    const prPath = path.join(tmpDir, 'PR_BODY.md');
    fs.writeFileSync(
      prPath,
      '## 1. Traceability\n\n<!-- AI-SDLC-LIFECYCLE-START -->\nold\n<!-- AI-SDLC-LIFECYCLE-END -->\n\n## 2. Matrix\n',
      'utf-8'
    );

    const first = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      updateFile: 'PR_BODY.md',
    });
    expect(first).toBe(true);
    const afterFirst = fs.readFileSync(prPath, 'utf-8');
    expect(afterFirst).toContain('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
    expect(afterFirst).toContain('## 1. Traceability');
    expect(afterFirst).toContain('## 2. Matrix');

    const second = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      file: 'PR_BODY.md',
    });
    expect(second).toBe(true);
    expect(fs.readFileSync(prPath, 'utf-8')).toBe(afterFirst);
  });

  it('emits structured JSON (PrLifecycleSyncResult) when --json is enabled', () => {
    const ok = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      json: true,
    });

    expect(ok).toBe(true);
    const raw = String(logSpy.mock.calls[0]?.[0] ?? '');
    const parsed = JSON.parse(raw);
    expect(parsed.lifecycleState).toBe('PR-LIFECYCLE-SYNCED');
    expect(parsed.state.changeId).toBe('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
    expect(parsed.markdown).toContain('<!-- AI-SDLC-LIFECYCLE-START -->');
  });

  it('fails closed with INVALID_OPTION when combining --stdin with --update-file/--file or conflicting file flags', () => {
    const combo1 = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      stdin: true,
      updateFile: 'PR_BODY.md',
    });
    expect(combo1).toBe(false);
    expect(errorSpy.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/INVALID_OPTION|PR-LIFECYCLE-BLOCKED/i);

    errorSpy.mockClear();
    const combo2 = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      stdin: true,
      file: 'PR_BODY.md',
    });
    expect(combo2).toBe(false);

    errorSpy.mockClear();
    const conflict = runPrSync({
      root: tmpDir,
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      updateFile: 'A.md',
      file: 'B.md',
    });
    expect(conflict).toBe(false);
    expect(errorSpy.mock.calls.map((c) => String(c[0])).join('\n')).toMatch(/INVALID_OPTION|PR-LIFECYCLE-BLOCKED/i);
  });

  it('exercises helper exports resolveTargetFileOption, buildPrSyncOptions, emitFilePrSync, emitStdinPrSync, emitPrSyncOutput, and reportPrSyncError', () => {
    expect(typeof emitFilePrSync).toBe('function');
    expect(typeof emitStdinPrSync).toBe('function');
    expect(resolveTargetFileOption({ updateFile: 'PR.md' })).toBe('PR.md');
    expect(resolveTargetFileOption({ file: 'PR.md' })).toBe('PR.md');
    expect(resolveTargetFileOption({})).toBeUndefined();

    const mapped = buildPrSyncOptions({
      change: 'chg-089',
      phase: 'step-5',
      task: 'TSK-089-02',
      checkpoint1: 'passed',
      checkpoint2: 'pending',
      nextRole: 'agent-developer',
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
    });
    expect(mapped.phase).toBe('step-5');
    expect(mapped.task).toBe('TSK-089-02');

    emitPrSyncOutput(
      tmpDir,
      undefined,
      {
        changeDir: 'chg-089-pr-lifecycle-handoff-template',
        changeId: 'CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        handoffId: 'HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        useCases: ['UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'],
        profile: 'minor',
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
        activePhase: 'step-5',
        activeTaskId: 'TSK-089-02',
        checkpoint1Status: 'passed',
        checkpoint2Status: 'pending',
        nextSpecialistRole: 'agent-developer',
        completedTasksCount: 1,
        totalTasksCount: 2,
      },
      { json: false }
    );
    expect(logSpy).toHaveBeenCalled();

    reportPrSyncError(new Error('unexpected failure'));
    expect(errorSpy.mock.calls.map((c) => String(c[0])).join('\n')).toContain('unexpected failure');
  });
});
