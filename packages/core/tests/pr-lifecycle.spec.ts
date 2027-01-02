/**
 * Cites: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE, LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE, SB-089-NOMINAL-PR-LIFECYCLE-SYNC, SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD
 * Tag: @FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001 @automated @regression @security
 */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  PR_LIFECYCLE_START_TAG,
  PR_LIFECYCLE_END_TAG,
  PrLifecycleValidationError,
  assertCanonicalTargetFile,
  assertValidActiveTaskId,
  assertValidBranch,
  assertValidCheckpoint,
  assertValidPhase,
  assembleLifecycleState,
  buildMetadataRows,
  buildMetadataTableLines,
  buildPhaseTableLines,
  buildResumptionBlockLines,
  detectGitBranch,
  extractUseCases,
  findAutoChangeDir,
  findExplicitChangeDir,
  formatPrLifecycleMarkdown,
  hasGitSegment,
  inferActivePhase,
  inferCheckpointStatuses,
  inferNextSpecialistRole,
  injectLifecycleIntoPrBody,
  isStrictlyWithinRoot,
  listActiveChangeDirs,
  normalizeForPlatformComparison,
  parseChangeProfile,
  parseFrontmatterRecord,
  parseTasksSummary,
  parseYamlRecord,
  readHandoffYaml,
  recordMarkerIfStandalone,
  resolveActivePrLifecycleState,
  resolveConfinedTargetFile,
  resolvePhaseOverrides,
  resolveRealRoot,
  sanitizeLifecycleField,
  scanStandaloneMarkers,
  summarizeTaskEntries,
  syncPrLifecycleFile,
  updateFenceState,
  walkAndRejectSymlinks,
  type PrLifecycleState,
} from '../src/reporters/pr-lifecycle.js';

interface ChangeFixtureOptions {
  changeDir?: string;
  changeId?: string;
  handoffId?: string;
  useCases?: string[];
  profile?: 'patch' | 'minor' | 'major';
  tasks?: Array<{ id: string; title: string; status: string }>;
}

function createWorkspaceWithChange(
  rootDir: string,
  opts: ChangeFixtureOptions = {}
): string {
  const changeDir = opts.changeDir ?? 'chg-089-pr-lifecycle-handoff-template';
  const changeId = opts.changeId ?? 'CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE';
  const handoffId = opts.handoffId ?? 'HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE';
  const useCases = opts.useCases ?? ['UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'];
  const profile = opts.profile ?? 'minor';
  const tasks = opts.tasks ?? [
    { id: 'TSK-089-01', title: 'Core PR lifecycle reporter', status: 'COMPLETED' },
    { id: 'TSK-089-02', title: 'CLI aisdlc pr sync command', status: 'IN_PROGRESS' },
    { id: 'TSK-089-03', title: 'PR templates and playbooks', status: 'PENDING' },
  ];

  const absChangeDir = path.join(rootDir, 'specs', 'changes', 'active', changeDir);
  fs.mkdirSync(absChangeDir, { recursive: true });

  const handoffYaml = [
    `id: ${handoffId}`,
    'type: handoff',
    'title: Living PR Lifecycle Tracker',
    `changeId: ${changeId}`,
    'version: 1.0.0',
    'subgraph:',
    '  useCases:',
    ...useCases.map((uc) => `    - ${uc}`),
    '  tasks:',
    ...tasks.map((t) => `    - ${t.id}`),
    '',
  ].join('\n');

  const specMd = [
    '---',
    `id: SPEC-${changeId}`,
    'type: delivery-spec',
    `change-id: ${changeId}`,
    `profile: ${profile}`,
    '---',
    `# Delivery Specification: ${changeId}`,
    '',
  ].join('\n');

  const tasksYamlLines =
    tasks.length === 0
      ? ['tasks: []']
      : [
          'tasks:',
          ...tasks.flatMap((t) => [
            `  - id: ${t.id}`,
            `    title: ${t.title}`,
            `    status: ${t.status}`,
          ]),
        ];

  const tasksMd = [
    '---',
    `id: TSK-PLAN-${changeId}`,
    'type: task-plan',
    `change-id: ${changeId}`,
    ...tasksYamlLines,
    '---',
    `# Task Breakdown: ${changeId}`,
    '',
  ].join('\n');

  fs.writeFileSync(path.join(absChangeDir, 'handoff.yaml'), handoffYaml, 'utf-8');
  fs.writeFileSync(path.join(absChangeDir, 'spec.md'), specMd, 'utf-8');
  fs.writeFileSync(path.join(absChangeDir, 'tasks.md'), tasksMd, 'utf-8');

  return absChangeDir;
}

function makeSampleState(overrides: Partial<PrLifecycleState> = {}): PrLifecycleState {
  return {
    changeDir: 'chg-089-pr-lifecycle-handoff-template',
    changeId: 'CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
    handoffId: 'HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
    useCases: ['UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'],
    profile: 'minor',
    branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
    activePhase: 'step-4',
    activeTaskId: 'TSK-089-02',
    checkpoint1Status: 'passed',
    checkpoint2Status: 'pending',
    nextSpecialistRole: 'agent-developer',
    completedTasksCount: 1,
    totalTasksCount: 3,
    ...overrides,
  };
}

describe('PR Lifecycle Core Reporter (CHG-089)', () => {
  let tmpRoot: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-pr-lifecycle-'));
  });

  afterEach(() => {
    try {
      fs.rmSync(tmpRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
    } catch {
      // ignore cleanup errors
    }
  });

  describe('sanitizeLifecycleField (non-reassembling sanitizer)', () => {
    it('strips HTML comment delimiters, backticks, pipes, newlines, and control characters without reassembly', () => {
      const pocs = [
        '<!<!----',
        '----->',
        '<!-- AI-SDLC-LIFECYCLE-END -->',
        '```bash\nrm -rf /\n```',
        'hello | world\r\nline2\x00\x1f\x7f',
      ];

      for (const payload of pocs) {
        const cleaned = sanitizeLifecycleField(payload);
        expect(cleaned).not.toContain('<');
        expect(cleaned).not.toContain('>');
        expect(cleaned).not.toContain('`');
        expect(cleaned).not.toContain('|');
        expect(cleaned).not.toContain('\r');
        expect(cleaned).not.toContain('\n');
        expect(cleaned).not.toContain('<!--');
        expect(cleaned).not.toContain('-->');
        expect(cleaned).not.toMatch(/[\x00-\x1f\x7f]/);
      }
    });

    it('preserves safe alphanumeric SDD identifiers and normalizes whitespace', () => {
      expect(sanitizeLifecycleField('  CHG-089   agent-developer  ')).toBe('CHG-089 agent-developer');
    });
  });

  describe('resolveActivePrLifecycleState', () => {
    it('resolves handoff.yaml, tasks.md, spec.md, branch, and task progress deterministically', () => {
      createWorkspaceWithChange(tmpRoot);

      const state = resolveActivePrLifecycleState(tmpRoot, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      });

      expect(state.changeDir).toBe('chg-089-pr-lifecycle-handoff-template');
      expect(state.changeId).toBe('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
      expect(state.handoffId).toBe('HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
      expect(state.useCases).toEqual(['UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE']);
      expect(state.profile).toBe('minor');
      expect(state.branch).toBe('feat/CHG-089-pr-lifecycle-handoff-template');
      expect(state.activeTaskId).toBe('TSK-089-02');
      expect(state.completedTasksCount).toBe(1);
      expect(state.totalTasksCount).toBe(3);
    });

    it('falls back to activeTaskId = "NONE" when all tasks are COMPLETED or tasks list is empty', () => {
      createWorkspaceWithChange(tmpRoot, {
        tasks: [
          { id: 'TSK-089-01', title: 'Done 1', status: 'COMPLETED' },
          { id: 'TSK-089-02', title: 'Done 2', status: 'COMPLETED' },
        ],
      });

      const completedState = resolveActivePrLifecycleState(tmpRoot, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      });
      expect(completedState.activeTaskId).toBe('NONE');
      expect(completedState.completedTasksCount).toBe(2);
      expect(completedState.totalTasksCount).toBe(2);

      const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-pr-lifecycle-empty-'));
      try {
        createWorkspaceWithChange(emptyRoot, { tasks: [] });
        const emptyState = resolveActivePrLifecycleState(emptyRoot, {
          branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
        });
        expect(emptyState.activeTaskId).toBe('NONE');
        expect(emptyState.totalTasksCount).toBe(0);
      } finally {
        fs.rmSync(emptyRoot, { recursive: true, force: true });
      }
    });

    it('throws MISSING_SDD_STATE when active change directory or handoff.yaml/tasks.md is missing', () => {
      expect(() =>
        resolveActivePrLifecycleState(tmpRoot, { branch: 'feat/CHG-089-missing' })
      ).toThrowError(PrLifecycleValidationError);

      try {
        resolveActivePrLifecycleState(tmpRoot, { branch: 'feat/CHG-089-missing' });
      } catch (err) {
        expect(err).toBeInstanceOf(PrLifecycleValidationError);
        expect((err as PrLifecycleValidationError).code).toBe('MISSING_SDD_STATE');
        expect((err as PrLifecycleValidationError).lifecycleState).toBe('PR-LIFECYCLE-BLOCKED');
      }
    });

    it('rejects path traversal segments in options.change with INVALID_OPTION', () => {
      createWorkspaceWithChange(tmpRoot);
      for (const badChange of ['../outside', 'a/b', 'a\\b']) {
        try {
          resolveActivePrLifecycleState(tmpRoot, {
            change: badChange,
            branch: 'feat/CHG-089-test',
          });
          expect.unreachable(`Expected INVALID_OPTION for change=${badChange}`);
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('INVALID_OPTION');
          expect((err as PrLifecycleValidationError).lifecycleState).toBe('PR-LIFECYCLE-BLOCKED');
        }
      }
    });

    it('enforces strict allowlist validation on branch and activeTaskId (rejecting shell metacharacters, .., and leading -)', () => {
      createWorkspaceWithChange(tmpRoot);

      const badBranches = [
        'feat/ok;rm -rf /',
        'feat/$(whoami)',
        'feat/`id`',
        'feat/a..b',
        '-leading-dash',
        'feat/with space',
      ];

      for (const branch of badBranches) {
        try {
          resolveActivePrLifecycleState(tmpRoot, { branch });
          expect.unreachable(`Expected INVALID_OPTION for branch=${branch}`);
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('INVALID_OPTION');
        }
      }

      const badTasks = ['TSK-089-01;echo pwn', 'TSK-089-$(id)', '../TSK-089-01', 'INVALID-123'];
      for (const task of badTasks) {
        try {
          resolveActivePrLifecycleState(tmpRoot, {
            branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
            task,
          });
          expect.unreachable(`Expected INVALID_OPTION for task=${task}`);
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('INVALID_OPTION');
        }
      }
    });
  });

  describe('formatPrLifecycleMarkdown', () => {
    it('renders deterministic LF-normalized marker-bounded lifecycle tracker and Cross-IDE resumption block', () => {
      const state = makeSampleState();
      const md = formatPrLifecycleMarkdown(state);
      const mdRepeat = formatPrLifecycleMarkdown(state);

      expect(md).toBe(mdRepeat);
      expect(md).not.toContain('\r\n');
      expect(md.startsWith(PR_LIFECYCLE_START_TAG)).toBe(true);
      expect(md.endsWith(PR_LIFECYCLE_END_TAG)).toBe(true);

      // Phase progression markers
      expect(md).toContain('[x]');
      expect(md).toContain('[>]');
      expect(md).toContain('[ ]');
      expect(md).toContain('Step 0');
      expect(md).toContain('Step 4');
      expect(md).toContain('Checkpoint 1');
      expect(md).toContain('Checkpoint 2');
      expect(md).toContain('Step 6');

      // Active change metadata
      expect(md).toContain(state.changeId);
      expect(md).toContain(state.handoffId);
      expect(md).toContain('UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
      expect(md).toContain('minor');
      expect(md).toContain(state.branch);
      expect(md).toContain('TSK-089-02');
      expect(md).toContain('1 / 3');
      expect(md).toContain('passed');
      expect(md).toContain('pending');
      expect(md).toContain('agent-developer');

      // Cross-IDE / Cloud Agent Resumption Block
      expect(md).toContain(
        `git fetch origin && git checkout ${state.branch} && git pull --ff-only origin ${state.branch}`
      );
      expect(md).toContain('npx aisdlc context pack TSK-089-02');
      expect(md).toContain(`specs/changes/active/${state.changeDir}/spec.md`);
      expect(md).toContain(`specs/changes/active/${state.changeDir}/design.md`);
      expect(md).toContain(`specs/changes/active/${state.changeDir}/tasks.md`);
      expect(md).toContain(`specs/changes/active/${state.changeDir}/handoff.yaml`);
      expect(md).toContain('get_active_handoff');
    });

    it('gracefully omits npx aisdlc context pack when activeTaskId is NONE or empty', () => {
      for (const activeTaskId of ['NONE', '']) {
        const md = formatPrLifecycleMarkdown(makeSampleState({ activeTaskId }));
        expect(md).not.toContain('npx aisdlc context pack');
        expect(md).toContain('No pending TSK-*');
      }
    });

    it('re-validates branch and activeTaskId as defense-in-depth and sanitizes dynamic metadata', () => {
      expect(() =>
        formatPrLifecycleMarkdown(makeSampleState({ branch: 'feat/bad;whoami' }))
      ).toThrowError(PrLifecycleValidationError);

      expect(() =>
        formatPrLifecycleMarkdown(makeSampleState({ activeTaskId: 'TSK-1;id' }))
      ).toThrowError(PrLifecycleValidationError);

      const md = formatPrLifecycleMarkdown(
        makeSampleState({
          nextSpecialistRole: 'agent-dev <!-- AI-SDLC-LIFECYCLE-END --> `bad`',
        })
      );
      // Only the real outer start/end markers should exist
      expect(md.split(PR_LIFECYCLE_START_TAG).length - 1).toBe(1);
      expect(md.split(PR_LIFECYCLE_END_TAG).length - 1).toBe(1);
    });
  });

  describe('injectLifecycleIntoPrBody', () => {
    const sections1To8 = [
      '## 1. SDD Identification & Traceability',
      'Human note 1.',
      '## 2. Plan Execution Matrix',
      '- [X] TSK-089-01',
      '## 8. Final Reviewer Sign-off',
      'Preserved verbatim.',
    ].join('\n');

    it('inserts the lifecycle block cleanly when markers are absent and preserves Sections 1-8', () => {
      const block = formatPrLifecycleMarkdown(makeSampleState());
      const merged = injectLifecycleIntoPrBody(sections1To8, block);

      expect(merged).toContain(block);
      expect(merged).toContain(sections1To8);
      expect(merged.indexOf(PR_LIFECYCLE_START_TAG)).toBeLessThan(
        merged.indexOf('## 1. SDD Identification & Traceability')
      );
    });

    it('replaces existing marker-bounded block idempotently while preserving bytes outside markers verbatim', () => {
      const before = '# PR Header\n\nCustom human intro.\n\n';
      const after = `\n\n${sections1To8}\n`;
      const initialBody = `${before}${PR_LIFECYCLE_START_TAG}\nStale content\n${PR_LIFECYCLE_END_TAG}${after}`;
      const block = formatPrLifecycleMarkdown(makeSampleState());

      const once = injectLifecycleIntoPrBody(initialBody, block);
      const twice = injectLifecycleIntoPrBody(once, block);

      expect(once).toBe(`${before}${block}${after}`);
      expect(twice).toBe(once);
      expect(once).not.toContain('Stale content');
    });

    it('ignores inline mentions and fenced code blocks containing marker strings', () => {
      const proseWithFence = [
        '## 1. Governance Notes',
        `This PR documents \`${PR_LIFECYCLE_START_TAG}\` and \`${PR_LIFECYCLE_END_TAG}\` inline.`,
        '',
        '```markdown',
        PR_LIFECYCLE_START_TAG,
        'Example inside backtick fence',
        PR_LIFECYCLE_END_TAG,
        '```',
        '',
        '~~~markdown',
        PR_LIFECYCLE_START_TAG,
        'Example inside tilde fence',
        PR_LIFECYCLE_END_TAG,
        '~~~',
      ].join('\n');

      const block = formatPrLifecycleMarkdown(makeSampleState());
      const merged = injectLifecycleIntoPrBody(proseWithFence, block);

      expect(merged.startsWith(block)).toBe(true);
      expect(merged).toContain(proseWithFence);
    });

    it('throws MALFORMED_MARKERS on orphan, reversed, or duplicated standalone markers', () => {
      const block = formatPrLifecycleMarkdown(makeSampleState());
      const malformedBodies = [
        `${PR_LIFECYCLE_START_TAG}\nmissing end`,
        `missing start\n${PR_LIFECYCLE_END_TAG}`,
        `${PR_LIFECYCLE_END_TAG}\ninverted\n${PR_LIFECYCLE_START_TAG}`,
        `${PR_LIFECYCLE_START_TAG}\n${PR_LIFECYCLE_START_TAG}\ndup start\n${PR_LIFECYCLE_END_TAG}`,
        `${PR_LIFECYCLE_START_TAG}\ndup end\n${PR_LIFECYCLE_END_TAG}\n${PR_LIFECYCLE_END_TAG}`,
      ];

      for (const badBody of malformedBodies) {
        try {
          injectLifecycleIntoPrBody(badBody, block);
          expect.unreachable(`Expected MALFORMED_MARKERS for body:\n${badBody}`);
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('MALFORMED_MARKERS');
          expect((err as PrLifecycleValidationError).lifecycleState).toBe('PR-LIFECYCLE-BLOCKED');
        }
      }
    });
  });

  describe('syncPrLifecycleFile (workspace confinement, EOL preservation & idempotency)', () => {
    it('updates a confined PR body file in-place and is byte-identical on second run', () => {
      const prFile = path.join(tmpRoot, 'PR_BODY.md');
      const original = `## 1. SDD Traceability\n\n${PR_LIFECYCLE_START_TAG}\nold\n${PR_LIFECYCLE_END_TAG}\n\n## 2. Matrix\n`;
      fs.writeFileSync(prFile, original, 'utf-8');

      const state = makeSampleState();
      const first = syncPrLifecycleFile(tmpRoot, 'PR_BODY.md', state);
      expect(first.lifecycleState).toBe('PR-LIFECYCLE-SYNCED');
      expect(first.changed).toBe(true);
      const afterFirst = fs.readFileSync(prFile, 'utf-8');

      const second = syncPrLifecycleFile(tmpRoot, 'PR_BODY.md', state);
      expect(second.lifecycleState).toBe('PR-LIFECYCLE-SYNCED');
      expect(second.changed).toBe(false);
      expect(fs.readFileSync(prFile, 'utf-8')).toBe(afterFirst);
    });

    it('preserves CRLF EOL on Windows-formatted target files and LF on POSIX files', () => {
      const crlfFile = path.join(tmpRoot, 'PR_CRLF.md');
      const crlfOriginal = `## 1. Header\r\n\r\n${PR_LIFECYCLE_START_TAG}\r\nold\r\n${PR_LIFECYCLE_END_TAG}\r\n\r\n## 2. Footer\r\n`;
      fs.writeFileSync(crlfFile, crlfOriginal, 'utf-8');

      const state = makeSampleState();
      const first = syncPrLifecycleFile(tmpRoot, 'PR_CRLF.md', state);
      expect(first.changed).toBe(true);
      const updated = fs.readFileSync(crlfFile, 'utf-8');
      expect(updated).toContain('\r\n');
      // Ensure no bare LF exists in a CRLF file
      expect(updated.replace(/\r\n/g, '')).not.toContain('\n');

      const second = syncPrLifecycleFile(tmpRoot, 'PR_CRLF.md', state);
      expect(second.changed).toBe(false);
    });

    it('throws distinct TARGET_FILE_NOT_FOUND on ENOENT without creating the file', () => {
      const missingRel = 'does-not-exist-pr.md';
      const missingAbs = path.join(tmpRoot, missingRel);

      try {
        syncPrLifecycleFile(tmpRoot, missingRel, makeSampleState());
        expect.unreachable('Expected TARGET_FILE_NOT_FOUND');
      } catch (err) {
        expect(err).toBeInstanceOf(PrLifecycleValidationError);
        expect((err as PrLifecycleValidationError).code).toBe('TARGET_FILE_NOT_FOUND');
      }
      expect(fs.existsSync(missingAbs)).toBe(false);
    });

    it('rejects .git paths case-insensitively with PATH_TRAVERSAL', () => {
      const gitHooksDir = path.join(tmpRoot, '.git', 'hooks');
      fs.mkdirSync(gitHooksDir, { recursive: true });
      const hookFile = path.join(gitHooksDir, 'pre-commit');
      fs.writeFileSync(hookFile, '#!/bin/sh\nexit 0\n', 'utf-8');

      for (const gitTarget of ['.git/hooks/pre-commit', '.GIT/hooks/pre-commit']) {
        try {
          syncPrLifecycleFile(tmpRoot, gitTarget, makeSampleState());
          expect.unreachable(`Expected PATH_TRAVERSAL for ${gitTarget}`);
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('PATH_TRAVERSAL');
        }
      }
      expect(fs.readFileSync(hookFile, 'utf-8')).toBe('#!/bin/sh\nexit 0\n');
    });

    it('rejects sibling-directory prefix confusion (repo vs repo-evil) with PATH_TRAVERSAL', () => {
      const siblingEvilDir = `${tmpRoot}-evil`;
      fs.mkdirSync(siblingEvilDir, { recursive: true });
      const evilFile = path.join(siblingEvilDir, 'pr.md');
      fs.writeFileSync(evilFile, '# untouched\n', 'utf-8');

      try {
        const relToEvil = path.relative(tmpRoot, evilFile);
        try {
          syncPrLifecycleFile(tmpRoot, relToEvil, makeSampleState());
          expect.unreachable('Expected PATH_TRAVERSAL for sibling prefix confusion');
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('PATH_TRAVERSAL');
        }
        expect(fs.readFileSync(evilFile, 'utf-8')).toBe('# untouched\n');
      } finally {
        fs.rmSync(siblingEvilDir, { recursive: true, force: true });
      }
    });

    it('rejects directory targets with PATH_TRAVERSAL', () => {
      const docsDir = path.join(tmpRoot, 'docs');
      fs.mkdirSync(docsDir, { recursive: true });

      try {
        syncPrLifecycleFile(tmpRoot, 'docs', makeSampleState());
        expect.unreachable('Expected PATH_TRAVERSAL for directory target');
      } catch (err) {
        expect(err).toBeInstanceOf(PrLifecycleValidationError);
        expect((err as PrLifecycleValidationError).code).toBe('PATH_TRAVERSAL');
      }
    });

    it('rejects ancestor directory symlinks and leaf symlinks pointing outside workspace with PATH_TRAVERSAL', () => {
      const outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-sdlc-outside-'));
      const outsideFile = path.join(outsideDir, 'secret.md');
      fs.writeFileSync(outsideFile, '# outside\n', 'utf-8');

      try {
        // Ancestor symlink (use junction on Windows so it works without admin privileges)
        const ancestorLink = path.join(tmpRoot, 'linked-dir');
        fs.symlinkSync(outsideDir, ancestorLink, process.platform === 'win32' ? 'junction' : 'dir');

        try {
          syncPrLifecycleFile(tmpRoot, path.join('linked-dir', 'secret.md'), makeSampleState());
          expect.unreachable('Expected PATH_TRAVERSAL for ancestor symlink');
        } catch (err) {
          expect(err).toBeInstanceOf(PrLifecycleValidationError);
          expect((err as PrLifecycleValidationError).code).toBe('PATH_TRAVERSAL');
        }

        // Leaf file symlink (if OS permits file symlink creation)
        const leafLink = path.join(tmpRoot, 'linked-pr.md');
        let leafCreated = false;
        try {
          fs.symlinkSync(outsideFile, leafLink, 'file');
          leafCreated = true;
        } catch (err) {
          expect(['EPERM', 'EACCES', 'ENOTSUP']).toContain((err as NodeJS.ErrnoException).code);
        }

        if (leafCreated) {
          try {
            syncPrLifecycleFile(tmpRoot, 'linked-pr.md', makeSampleState());
            expect.unreachable('Expected PATH_TRAVERSAL for leaf symlink');
          } catch (err) {
            expect(err).toBeInstanceOf(PrLifecycleValidationError);
            expect((err as PrLifecycleValidationError).code).toBe('PATH_TRAVERSAL');
          }
        }

        expect(fs.readFileSync(outsideFile, 'utf-8')).toBe('# outside\n');
      } finally {
        fs.rmSync(outsideDir, { recursive: true, force: true });
      }
    });
  });

  describe('internal helpers (1:1 unit coverage)', () => {
    it('validates allowlists, YAML/frontmatter parsing, inference, formatting, markers, and confinement helpers', () => {
      expect(assertValidBranch('feat/CHG-089')).toBe('feat/CHG-089');
      expect(assertValidActiveTaskId('TSK-089-01')).toBe('TSK-089-01');
      expect(assertValidPhase('step-4')).toBe('step-4');
      expect(assertValidCheckpoint('passed', 'checkpoint1')).toBe('passed');
      expect(typeof detectGitBranch(tmpRoot)).toBe('string');

      expect(parseYamlRecord('key: val')?.key).toBe('val');
      expect(parseYamlRecord(':::bad: [')).toBeNull();
      expect(parseFrontmatterRecord('---\nprofile: major\n---\n# Title')?.profile).toBe('major');
      expect(parseFrontmatterRecord('# No FM')).toBeNull();

      const changeAbsDir = createWorkspaceWithChange(tmpRoot);
      const activeRoot = path.join(tmpRoot, 'specs', 'changes', 'active');
      const dirs = listActiveChangeDirs(activeRoot);
      expect(dirs).toEqual(['chg-089-pr-lifecycle-handoff-template']);
      expect(findExplicitChangeDir(activeRoot, dirs, 'CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE')).toBe(dirs[0]);
      expect(findAutoChangeDir(activeRoot, dirs, 'feat/CHG-089-pr-lifecycle-handoff-template')).toBe(dirs[0]);

      const handoff = readHandoffYaml(changeAbsDir);
      expect(handoff).not.toBeNull();
      expect(extractUseCases(handoff!)).toEqual(['UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE']);
      expect(parseChangeProfile(changeAbsDir)).toBe('minor');
      expect(parseTasksSummary(changeAbsDir).activeTaskId).toBe('TSK-089-02');
      expect(summarizeTaskEntries([{ id: 'TSK-1', status: 'COMPLETED' }]).activeTaskId).toBe('NONE');

      expect(inferActivePhase(0, 0)).toBe('step-2');
      expect(inferActivePhase(0, 2)).toBe('step-4');
      expect(inferActivePhase(1, 2)).toBe('step-5');
      expect(inferActivePhase(2, 2)).toBe('checkpoint-2');
      expect(inferCheckpointStatuses('step-5')).toEqual({ cp1: 'passed', cp2: 'pending' });
      expect(inferNextSpecialistRole('step-4')).toBe('agent-developer');

      const overrides = resolvePhaseOverrides(parseTasksSummary(changeAbsDir), {});
      expect(overrides.activeTaskId).toBe('TSK-089-02');
      const assembled = assembleLifecycleState(dirs[0], changeAbsDir, handoff!, 'feat/CHG-089', {});
      expect(assembled.changeId).toBe('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
      expect(buildPhaseTableLines('step-4').join('\n')).toContain('[>]');
      expect(buildMetadataRows(assembled)).toHaveLength(10);
      expect(buildMetadataTableLines(assembled).join('\n')).toContain('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE');
      expect(buildResumptionBlockLines(assembled).join('\n')).toContain('git fetch origin');

      expect(updateFenceState('```ts', null)).toEqual({ char: '`', len: 3 });
      expect(updateFenceState('```', { char: '`', len: 3 })).toBeNull();
      const starts: Array<{ startOffset: number; endOffset: number }> = [];
      const ends: Array<{ startOffset: number; endOffset: number }> = [];
      recordMarkerIfStandalone(PR_LIFECYCLE_START_TAG, 0, 31, starts, ends);
      recordMarkerIfStandalone(PR_LIFECYCLE_END_TAG, 32, 61, starts, ends);
      expect(starts).toHaveLength(1);
      expect(ends).toHaveLength(1);
      expect(scanStandaloneMarkers(`${PR_LIFECYCLE_START_TAG}\n${PR_LIFECYCLE_END_TAG}`).starts).toHaveLength(1);

      const realRoot = resolveRealRoot(tmpRoot);
      const prFile = path.join(realRoot, 'PR_HELPER.md');
      fs.writeFileSync(prFile, '# helper\n', 'utf-8');
      expect(normalizeForPlatformComparison(prFile)).toBe(process.platform === 'win32' ? prFile.toLowerCase() : prFile);
      expect(isStrictlyWithinRoot(prFile, realRoot)).toBe(true);
      expect(hasGitSegment('.GIT/config')).toBe(true);
      expect(hasGitSegment('PR_HELPER.md')).toBe(false);
      expect(() => walkAndRejectSymlinks(realRoot, 'PR_HELPER.md')).not.toThrow();
      expect(assertCanonicalTargetFile(realRoot, prFile, 'PR_HELPER.md')).toBe(fs.realpathSync(prFile));
      expect(resolveConfinedTargetFile(tmpRoot, 'PR_HELPER.md')).toBe(fs.realpathSync(prFile));
    });
  });
});
