/**
 * AI-SDLC: Living Pull Request Lifecycle Tracker & Cross-IDE Resumption Reporter
 * Cites: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE, LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import yaml from 'js-yaml';
import { atomicWriteFile, canonicalSort } from '../utils/fs.js';

export const PR_LIFECYCLE_START_TAG = '<!-- AI-SDLC-LIFECYCLE-START -->';
export const PR_LIFECYCLE_END_TAG = '<!-- AI-SDLC-LIFECYCLE-END -->';

export type PrLifecyclePhaseId =
  | 'step-0'
  | 'step-1'
  | 'step-2'
  | 'checkpoint-1'
  | 'step-4'
  | 'step-5'
  | 'checkpoint-2'
  | 'step-6';

export type PrCheckpointStatus = 'pending' | 'passed' | 'blocked';

export type PrLifecycleErrorCode =
  | 'PATH_TRAVERSAL'
  | 'TARGET_FILE_NOT_FOUND'
  | 'MISSING_SDD_STATE'
  | 'MALFORMED_MARKERS'
  | 'INVALID_OPTION';

export interface PrLifecycleState {
  changeDir: string;
  changeId: string;
  handoffId: string;
  useCases: string[];
  profile: 'patch' | 'minor' | 'major';
  branch: string;
  activePhase: PrLifecyclePhaseId;
  activeTaskId: string;
  checkpoint1Status: PrCheckpointStatus;
  checkpoint2Status: PrCheckpointStatus;
  nextSpecialistRole: string;
  completedTasksCount: number;
  totalTasksCount: number;
}

export interface PrLifecycleSyncOptions {
  change?: string;
  phase?: PrLifecyclePhaseId;
  task?: string;
  checkpoint1?: PrCheckpointStatus;
  checkpoint2?: PrCheckpointStatus;
  nextRole?: string;
  branch?: string;
}

export interface PrLifecycleSyncResult {
  state: PrLifecycleState;
  lifecycleState: 'PR-LIFECYCLE-SYNCED';
  markdown: string;
  updatedFile?: string;
  changed: boolean;
}

export class PrLifecycleValidationError extends Error {
  readonly code: PrLifecycleErrorCode;
  readonly lifecycleState = 'PR-LIFECYCLE-BLOCKED' as const;

  constructor(code: PrLifecycleErrorCode, message: string) {
    super(message);
    this.name = 'PrLifecycleValidationError';
    this.code = code;
  }
}

interface PhaseDefinition {
  readonly id: PrLifecyclePhaseId;
  readonly label: string;
  readonly defaultNextRole: string;
}

const CANONICAL_PHASES: readonly PhaseDefinition[] = [
  { id: 'step-0', label: 'Step 0: Scope & Draft PR', defaultNextRole: 'agent-product-analyst' },
  { id: 'step-1', label: 'Step 1: Product / Security / Privacy', defaultNextRole: 'agent-system-architect' },
  { id: 'step-2', label: 'Step 2: SDD & Technical Design', defaultNextRole: 'agent-auditor / agent-adversary' },
  { id: 'checkpoint-1', label: 'Checkpoint 1 + Human Gate 1', defaultNextRole: 'agent-qa-engineer' },
  { id: 'step-4', label: 'Step 4: Red QA (Failing Tests)', defaultNextRole: 'agent-developer' },
  { id: 'step-5', label: 'Step 5: Green & Refactor Dev', defaultNextRole: 'agent-expert-user' },
  { id: 'checkpoint-2', label: 'Checkpoint 2 (Pre-Merge Audit)', defaultNextRole: 'Tech Lead (Human Gate 2)' },
  { id: 'step-6', label: 'Step 6: Ready for Review & Integration', defaultNextRole: 'Tech Lead (Merge & Integrate)' },
];

const VALID_PHASES = new Set<string>(CANONICAL_PHASES.map((p) => p.id));
const VALID_CHECKPOINTS = new Set<string>(['pending', 'passed', 'blocked']);
const VALID_PROFILES = new Set<string>(['patch', 'minor', 'major']);
const BRANCH_ALLOWLIST = /^[A-Za-z0-9._/-]+$/;
const TASK_ID_ALLOWLIST = /^(TSK-[A-Za-z0-9-]+|NONE)$/;
const UNSAFE_FIELD_CHARS = /[<>`|\r\n\x00-\x1f\x7f]+/g;
const SPEC_FILES = ['spec.md', 'design.md', 'tasks.md', 'handoff.yaml'] as const;

/**
 * Non-reassembling field sanitizer: strips HTML delimiters, backticks, pipes,
 * newlines, and ASCII control characters so comment tags or fences can never form.
 */
export function sanitizeLifecycleField(value: string): string {
  return String(value ?? '')
    .replace(UNSAFE_FIELD_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function assertValidBranch(branch: string): string {
  if (!branch || branch.startsWith('-') || branch.includes('..') || !BRANCH_ALLOWLIST.test(branch)) {
    throw new PrLifecycleValidationError(
      'INVALID_OPTION',
      `Invalid branch name "${sanitizeLifecycleField(branch)}": must match allowlist and exclude ".." or leading "-".`
    );
  }
  return branch;
}

export function assertValidActiveTaskId(taskId: string): string {
  if (taskId === '' || TASK_ID_ALLOWLIST.test(taskId)) {
    return taskId;
  }
  throw new PrLifecycleValidationError(
    'INVALID_OPTION',
    `Invalid active task ID "${sanitizeLifecycleField(taskId)}": expected TSK-* or NONE.`
  );
}

export function assertValidPhase(phase: string): PrLifecyclePhaseId {
  if (!VALID_PHASES.has(phase)) {
    throw new PrLifecycleValidationError(
      'INVALID_OPTION',
      `Invalid lifecycle phase "${sanitizeLifecycleField(phase)}".`
    );
  }
  return phase as PrLifecyclePhaseId;
}

export function assertValidCheckpoint(status: string, field: string): PrCheckpointStatus {
  if (!VALID_CHECKPOINTS.has(status)) {
    throw new PrLifecycleValidationError(
      'INVALID_OPTION',
      `Invalid ${field} status "${sanitizeLifecycleField(status)}": expected pending, passed, or blocked.`
    );
  }
  return status as PrCheckpointStatus;
}

export function detectGitBranch(rootDir: string): string {
  try {
    const out = execFileSync('git', ['branch', '--show-current'], {
      cwd: rootDir,
      shell: false,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || 'detached-head';
  } catch {
    return 'detached-head';
  }
}

export function parseYamlRecord(raw: string): Record<string, unknown> | null {
  try {
    const parsed = yaml.load(raw);
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseFrontmatterRecord(content: string): Record<string, unknown> | null {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? parseYamlRecord(match[1]) : null;
}

export function readHandoffYaml(changeAbsDir: string): Record<string, unknown> | null {
  const handoffPath = path.join(changeAbsDir, 'handoff.yaml');
  return fs.existsSync(handoffPath) ? parseYamlRecord(fs.readFileSync(handoffPath, 'utf-8')) : null;
}

export function listActiveChangeDirs(activeRoot: string): string[] {
  if (!fs.existsSync(activeRoot)) return [];
  return fs
    .readdirSync(activeRoot)
    .filter((entry) => fs.statSync(path.join(activeRoot, entry)).isDirectory())
    .sort(canonicalSort);
}

export function findExplicitChangeDir(activeRoot: string, dirs: string[], changeOption: string): string {
  if (!changeOption || changeOption.includes('..') || changeOption.includes('/') || changeOption.includes('\\')) {
    throw new PrLifecycleValidationError('INVALID_OPTION', `Invalid --change identifier "${sanitizeLifecycleField(changeOption)}".`);
  }
  if (dirs.includes(changeOption)) return changeOption;
  const matched = dirs.find((dir) => String(readHandoffYaml(path.join(activeRoot, dir))?.changeId ?? '') === changeOption);
  if (matched) return matched;
  throw new PrLifecycleValidationError(
    'MISSING_SDD_STATE',
    `Active SDD change "${sanitizeLifecycleField(changeOption)}" not found under specs/changes/active/.`
  );
}

export function findAutoChangeDir(activeRoot: string, dirs: string[], branch: string): string {
  const lowerBranch = branch.toLowerCase();
  const matched = dirs.find((dir) => {
    const handoffId = String(readHandoffYaml(path.join(activeRoot, dir))?.changeId ?? '').toLowerCase();
    return lowerBranch.includes(dir.toLowerCase()) || (handoffId.length > 0 && lowerBranch.includes(handoffId));
  });
  if (matched) return matched;
  if (dirs.length === 1) return dirs[0];
  throw new PrLifecycleValidationError(
    'MISSING_SDD_STATE',
    'Could not unambiguously resolve an active SDD change under specs/changes/active/.'
  );
}

export interface ParsedTaskSummary {
  activeTaskId: string;
  completedTasksCount: number;
  totalTasksCount: number;
}

export function summarizeTaskEntries(rawTasks: unknown[]): ParsedTaskSummary {
  const records = rawTasks.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null);
  const completedTasksCount = records.filter((t) => String(t.status ?? '').toUpperCase() === 'COMPLETED').length;
  const nextTask = records.find((t) => String(t.status ?? '').toUpperCase() !== 'COMPLETED');
  const activeTaskId = typeof nextTask?.id === 'string' && nextTask.id.trim() ? nextTask.id.trim() : 'NONE';
  return { activeTaskId, completedTasksCount, totalTasksCount: rawTasks.length };
}

export function parseTasksSummary(changeAbsDir: string): ParsedTaskSummary {
  const tasksPath = path.join(changeAbsDir, 'tasks.md');
  if (!fs.existsSync(tasksPath)) {
    throw new PrLifecycleValidationError('MISSING_SDD_STATE', 'Missing required tasks.md in active SDD change.');
  }
  const fm = parseFrontmatterRecord(fs.readFileSync(tasksPath, 'utf-8'));
  if (!fm || !Array.isArray(fm.tasks)) {
    throw new PrLifecycleValidationError('MISSING_SDD_STATE', 'Unparseable or missing tasks[] in tasks.md.');
  }
  return summarizeTaskEntries(fm.tasks);
}

export function parseChangeProfile(changeAbsDir: string): 'patch' | 'minor' | 'major' {
  const specPath = path.join(changeAbsDir, 'spec.md');
  if (!fs.existsSync(specPath)) return 'minor';
  const fm = parseFrontmatterRecord(fs.readFileSync(specPath, 'utf-8'));
  const raw = fm ? String(fm.profile ?? 'minor').toLowerCase() : 'minor';
  return VALID_PROFILES.has(raw) ? (raw as 'patch' | 'minor' | 'major') : 'minor';
}

export function extractUseCases(handoff: Record<string, unknown>): string[] {
  const subgraph = handoff.subgraph;
  if (typeof subgraph !== 'object' || subgraph === null) return [];
  const rawList = (subgraph as Record<string, unknown>).useCases;
  return Array.isArray(rawList) ? rawList.map(String).filter((item) => item.trim().length > 0) : [];
}

export function inferActivePhase(completed: number, total: number): PrLifecyclePhaseId {
  if (total === 0) return 'step-2';
  if (completed === 0) return 'step-4';
  return completed < total ? 'step-5' : 'checkpoint-2';
}

export function inferCheckpointStatuses(phase: PrLifecyclePhaseId): {
  cp1: PrCheckpointStatus;
  cp2: PrCheckpointStatus;
} {
  const idx = CANONICAL_PHASES.findIndex((p) => p.id === phase);
  const cp1Idx = CANONICAL_PHASES.findIndex((p) => p.id === 'checkpoint-1');
  const cp2Idx = CANONICAL_PHASES.findIndex((p) => p.id === 'checkpoint-2');
  return { cp1: idx > cp1Idx ? 'passed' : 'pending', cp2: idx > cp2Idx ? 'passed' : 'pending' };
}

export function inferNextSpecialistRole(phase: PrLifecyclePhaseId): string {
  return CANONICAL_PHASES.find((p) => p.id === phase)?.defaultNextRole ?? 'agent-developer';
}

export function resolvePhaseOverrides(
  taskSummary: ParsedTaskSummary,
  options: PrLifecycleSyncOptions
): {
  activeTaskId: string;
  activePhase: PrLifecyclePhaseId;
  checkpoint1Status: PrCheckpointStatus;
  checkpoint2Status: PrCheckpointStatus;
  nextSpecialistRole: string;
} {
  const activeTaskId = assertValidActiveTaskId(options.task ?? taskSummary.activeTaskId);
  const activePhase = options.phase
    ? assertValidPhase(options.phase)
    : inferActivePhase(taskSummary.completedTasksCount, taskSummary.totalTasksCount);
  const inferred = inferCheckpointStatuses(activePhase);
  return {
    activeTaskId,
    activePhase,
    checkpoint1Status: options.checkpoint1 ? assertValidCheckpoint(options.checkpoint1, 'checkpoint1') : inferred.cp1,
    checkpoint2Status: options.checkpoint2 ? assertValidCheckpoint(options.checkpoint2, 'checkpoint2') : inferred.cp2,
    nextSpecialistRole: options.nextRole ?? inferNextSpecialistRole(activePhase),
  };
}

export function assembleLifecycleState(
  changeDir: string,
  changeAbsDir: string,
  handoff: Record<string, unknown>,
  branch: string,
  options: PrLifecycleSyncOptions
): PrLifecycleState {
  const taskSummary = parseTasksSummary(changeAbsDir);
  const overrides = resolvePhaseOverrides(taskSummary, options);
  return {
    changeDir,
    changeId: String(handoff.changeId),
    handoffId: String(handoff.id),
    useCases: extractUseCases(handoff),
    profile: parseChangeProfile(changeAbsDir),
    branch,
    ...overrides,
    completedTasksCount: taskSummary.completedTasksCount,
    totalTasksCount: taskSummary.totalTasksCount,
  };
}

export function resolveActivePrLifecycleState(
  rootDir: string,
  options: PrLifecycleSyncOptions = {}
): PrLifecycleState {
  const branch = assertValidBranch(options.branch !== undefined ? options.branch : detectGitBranch(rootDir));
  const activeRoot = path.join(rootDir, 'specs', 'changes', 'active');
  const dirs = listActiveChangeDirs(activeRoot);
  const changeDir = options.change !== undefined ? findExplicitChangeDir(activeRoot, dirs, options.change) : findAutoChangeDir(activeRoot, dirs, branch);
  const changeAbsDir = path.join(activeRoot, changeDir);
  const handoff = readHandoffYaml(changeAbsDir);
  if (!handoff || !handoff.changeId || !handoff.id) {
    throw new PrLifecycleValidationError('MISSING_SDD_STATE', 'Missing or invalid handoff.yaml in active SDD change.');
  }
  return assembleLifecycleState(changeDir, changeAbsDir, handoff, branch, options);
}

export function buildPhaseTableLines(activePhase: PrLifecyclePhaseId): string[] {
  const activeIdx = CANONICAL_PHASES.findIndex((p) => p.id === activePhase);
  const rows = CANONICAL_PHASES.map((phase, i) => {
    const marker = i < activeIdx ? '[x]' : i === activeIdx ? '[>]' : '[ ]';
    return `| \`${marker}\` | ${phase.label} |`;
  });
  return ['#### Phase Progression', '', '| Status | Phase |', '| :---: | :--- |', ...rows];
}

export function buildMetadataRows(state: PrLifecycleState): Array<[string, string]> {
  const useCasesText = state.useCases.length > 0 ? state.useCases.map(sanitizeLifecycleField).join(', ') : 'N/A';
  const taskDisplay = state.activeTaskId ? sanitizeLifecycleField(state.activeTaskId) : 'NONE';
  return [
    ['Change ID', `\`${sanitizeLifecycleField(state.changeId)}\``],
    ['Handoff ID', `\`${sanitizeLifecycleField(state.handoffId)}\``],
    ['Use Cases', `\`${useCasesText}\``],
    ['Friction Profile', `\`${sanitizeLifecycleField(state.profile)}\``],
    ['Working Branch', `\`${state.branch}\``],
    ['Active Task', `\`${taskDisplay}\``],
    ['Task Progress', `${state.completedTasksCount} / ${state.totalTasksCount}`],
    ['Checkpoint 1', `\`${state.checkpoint1Status}\``],
    ['Checkpoint 2', `\`${state.checkpoint2Status}\``],
    ['Next Recommended Specialist Role', `\`${sanitizeLifecycleField(state.nextSpecialistRole)}\``],
  ];
}

export function buildMetadataTableLines(state: PrLifecycleState): string[] {
  const formatted = buildMetadataRows(state).map(([label, value]) => `| **${label}** | ${value} |`);
  return ['#### Active Change Metadata', '', '| Field | Value |', '| :--- | :--- |', ...formatted];
}

export function buildResumptionBlockLines(state: PrLifecycleState): string[] {
  const safeDir = sanitizeLifecycleField(state.changeDir);
  const hasTask = state.activeTaskId.length > 0 && state.activeTaskId !== 'NONE';
  const contextLine = hasTask ? `npx aisdlc context pack ${state.activeTaskId}` : '# No pending TSK-* — inspect tasks.md';
  const specPaths = SPEC_FILES.map((file) => `  - \`specs/changes/active/${safeDir}/${file}\``);
  return [
    '#### Cross-IDE / Cloud Agent Resumption Block',
    '',
    '```bash',
    `git fetch origin && git checkout ${state.branch} && git pull --ff-only origin ${state.branch}`,
    contextLine,
    '```',
    '',
    '- **On-Disk SDD Specifications**:',
    ...specPaths,
    '- **MCP Hydration (Optional)**: Call `get_active_handoff` to resume directly from the canonical handoff graph.',
    '- **Sync Command**: `gh pr view --json body -q .body | aisdlc pr sync --stdin | gh pr edit --body-file -`',
  ];
}

export function formatPrLifecycleMarkdown(state: PrLifecycleState): string {
  assertValidBranch(state.branch);
  assertValidActiveTaskId(state.activeTaskId);
  assertValidPhase(state.activePhase);
  assertValidCheckpoint(state.checkpoint1Status, 'checkpoint1');
  assertValidCheckpoint(state.checkpoint2Status, 'checkpoint2');

  return [
    PR_LIFECYCLE_START_TAG,
    '### Living PR Lifecycle Tracker',
    '',
    ...buildPhaseTableLines(state.activePhase),
    '',
    ...buildMetadataTableLines(state),
    '',
    ...buildResumptionBlockLines(state),
    PR_LIFECYCLE_END_TAG,
  ].join('\n');
}

export interface MarkerMatch {
  startOffset: number;
  endOffset: number;
}

export function updateFenceState(
  trimmed: string,
  activeFence: { char: string; len: number } | null
): { char: string; len: number } | null {
  const match = trimmed.match(/^(`{3,}|~{3,})/);
  if (!match) return activeFence;
  const fenceChar = match[1][0];
  const fenceLen = match[1].length;
  if (!activeFence) return { char: fenceChar, len: fenceLen };
  if (activeFence.char === fenceChar && fenceLen >= activeFence.len && trimmed.slice(fenceLen).trim() === '') {
    return null;
  }
  return activeFence;
}

export function recordMarkerIfStandalone(
  trimmed: string,
  startOffset: number,
  endOffset: number,
  starts: MarkerMatch[],
  ends: MarkerMatch[]
): void {
  if (trimmed === PR_LIFECYCLE_START_TAG) starts.push({ startOffset, endOffset });
  else if (trimmed === PR_LIFECYCLE_END_TAG) ends.push({ startOffset, endOffset });
}

export function scanStandaloneMarkers(body: string): { starts: MarkerMatch[]; ends: MarkerMatch[] } {
  const starts: MarkerMatch[] = [];
  const ends: MarkerMatch[] = [];
  let activeFence: { char: string; len: number } | null = null;
  let offset = 0;

  while (offset <= body.length) {
    const lfIdx = body.indexOf('\n', offset);
    const lineEnd = lfIdx === -1 ? body.length : lfIdx;
    const contentEnd = lineEnd > offset && body[lineEnd - 1] === '\r' ? lineEnd - 1 : lineEnd;
    const trimmed = body.slice(offset, contentEnd).trim();
    activeFence = updateFenceState(trimmed, activeFence);
    if (!activeFence) recordMarkerIfStandalone(trimmed, offset, contentEnd, starts, ends);
    if (lfIdx === -1) break;
    offset = lfIdx + 1;
  }

  return { starts, ends };
}

export function injectLifecycleIntoPrBody(originalBody: string, lifecycleMarkdown: string): string {
  const { starts, ends } = scanStandaloneMarkers(originalBody);

  if (starts.length === 0 && ends.length === 0) {
    const trimmedRest = originalBody.trimStart();
    if (!trimmedRest) return lifecycleMarkdown;
    const eol = lifecycleMarkdown.includes('\r\n') ? '\r\n' : '\n';
    return `${lifecycleMarkdown}${eol}${eol}${trimmedRest}`;
  }

  if (starts.length === 1 && ends.length === 1 && starts[0].startOffset < ends[0].startOffset) {
    return originalBody.slice(0, starts[0].startOffset) + lifecycleMarkdown + originalBody.slice(ends[0].endOffset);
  }

  throw new PrLifecycleValidationError(
    'MALFORMED_MARKERS',
    `Malformed AI-SDLC-LIFECYCLE markers (found ${starts.length} start tag(s) and ${ends.length} end tag(s)).`
  );
}

export function normalizeForPlatformComparison(p: string): string {
  return process.platform === 'win32' ? p.toLowerCase() : p;
}

export function isStrictlyWithinRoot(candidatePath: string, realRoot: string): boolean {
  const normCandidate = normalizeForPlatformComparison(candidatePath);
  const normRoot = normalizeForPlatformComparison(realRoot);
  const prefix = normRoot.endsWith(path.sep) ? normRoot : normRoot + path.sep;
  return normCandidate.startsWith(prefix);
}

export function hasGitSegment(relativePath: string): boolean {
  return relativePath.split(/[\\/]+/).some((segment) => segment.toLowerCase() === '.git');
}

export function walkAndRejectSymlinks(realRoot: string, relativePath: string): void {
  const segments = relativePath.split(/[\\/]+/).filter((s) => s.length > 0);
  let current = realRoot;

  for (const segment of segments) {
    current = path.join(current, segment);
    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(current);
    } catch (err: unknown) {
      const code = (err as NodeJS.ErrnoException).code;
      const errCode = code === 'ENOENT' ? 'TARGET_FILE_NOT_FOUND' : 'PATH_TRAVERSAL';
      throw new PrLifecycleValidationError(errCode, `Cannot access target path "${relativePath}".`);
    }
    if (stat.isSymbolicLink()) {
      throw new PrLifecycleValidationError('PATH_TRAVERSAL', `Symlink rejected in target path: "${relativePath}".`);
    }
  }
}

export function resolveRealRoot(rootDir: string): string {
  try {
    return fs.realpathSync(rootDir);
  } catch {
    throw new PrLifecycleValidationError('PATH_TRAVERSAL', 'Invalid workspace root directory.');
  }
}

export function assertCanonicalTargetFile(realRoot: string, resolvedTarget: string, targetFile: string): string {
  const realTarget = fs.realpathSync(resolvedTarget);
  const canonicalRel = path.relative(realRoot, realTarget);
  if (!isStrictlyWithinRoot(realTarget, realRoot) || hasGitSegment(canonicalRel) || !fs.lstatSync(realTarget).isFile()) {
    throw new PrLifecycleValidationError('PATH_TRAVERSAL', `Canonical target path violates confinement: "${targetFile}".`);
  }
  return realTarget;
}

export function resolveConfinedTargetFile(rootDir: string, targetFile: string): string {
  const realRoot = resolveRealRoot(rootDir);
  const resolvedTarget = path.resolve(realRoot, targetFile);
  const lexicalRel = path.relative(realRoot, resolvedTarget);
  if (!isStrictlyWithinRoot(resolvedTarget, realRoot) || hasGitSegment(lexicalRel)) {
    throw new PrLifecycleValidationError('PATH_TRAVERSAL', `Target path violates confinement: "${targetFile}".`);
  }
  walkAndRejectSymlinks(realRoot, lexicalRel);
  return assertCanonicalTargetFile(realRoot, resolvedTarget, targetFile);
}

export function syncPrLifecycleFile(
  rootDir: string,
  targetFile: string,
  state: PrLifecycleState
): PrLifecycleSyncResult {
  const realTarget = resolveConfinedTargetFile(rootDir, targetFile);
  const original = fs.readFileSync(realTarget, 'utf-8');
  const markdown = formatPrLifecycleMarkdown(state);
  const adaptedMarkdown = original.includes('\r\n') ? markdown.replace(/\n/g, '\r\n') : markdown;
  const updated = injectLifecycleIntoPrBody(original, adaptedMarkdown);
  const changed = updated !== original;

  if (changed) {
    atomicWriteFile(realTarget, updated);
  }

  return {
    state,
    lifecycleState: 'PR-LIFECYCLE-SYNCED',
    markdown,
    updatedFile: realTarget,
    changed,
  };
}
