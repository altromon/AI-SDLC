/**
 * AI-SDLC: Git Commit Trailers Parser and Extraction Engine
 */

import { execFileSync } from 'child_process';

export type ReasoningEffort = 'low' | 'medium' | 'high' | 'max';

const VALID_REASONING_EFFORTS: ReadonlySet<string> = new Set(['low', 'medium', 'high', 'max']);

export function normalizeReasoningEffort(raw?: string): ReasoningEffort | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim().toLowerCase();
  return VALID_REASONING_EFFORTS.has(normalized) ? (normalized as ReasoningEffort) : undefined;
}

export interface CommitTrailers {
  taskId?: string;
  parentRef?: string;
  authorType: 'human' | 'agent';
  aiModel?: string;
  reasoningEffort?: ReasoningEffort;
  escalationTarget?: 'ARCHITECTURE' | 'PRODUCT';
  promptTokens: number;
  completionTokens: number;
  activeTimeSeconds: number;
  isTelemetryEstimated?: boolean;
}

export interface CommitKpiRecord {
  sha: string;
  authorName: string;
  authorEmail: string;
  date: string;
  subject: string;
  trailers: CommitTrailers;
  linesAdded: number;
  linesDeleted: number;
  isBugFix: boolean;
  touchedFiles?: string[];
}

const TRAILER_REGEXES = {
  taskId: /^[ \t]*Task-ID:[ \t]*([^\s\r\n][^\r\n]*)$/im,
  parentRef: /^[ \t]*Parent-Ref:[ \t]*([^\s\r\n][^\r\n]*)$/im,
  authorType: /^[ \t]*Author-Type:[ \t]*(human|agent)[ \t]*$/im,
  aiModel: /^[ \t]*AI-Model:[ \t]*([^\s\r\n][^\r\n]*)$/im,
  reasoningEffort: /^[ \t]*AI-Reasoning-Effort:[ \t]*([^\s\r\n][^\r\n]*)$/im,
  escalationTarget: /^[ \t]*Escalation-Target:[ \t]*(ARCHITECTURE|PRODUCT)[ \t]*$/im,
  promptTokens: /^[ \t]*Prompt-Tokens:[ \t]*([0-9]+)[ \t]*$/im,
  completionTokens: /^[ \t]*Completion-Tokens:[ \t]*([0-9]+)[ \t]*$/im,
  activeTimeSeconds: /^[ \t]*Active-Time-Seconds:[ \t]*([0-9]+)[ \t]*$/im,
};

export function parseTrailerInt(match: RegExpMatchArray | null): number {
  if (!match) return 0;
  const val = parseInt(match[1], 10);
  return isNaN(val) ? 0 : val;
}

export function resolveAuthorType(
  authorTypeMatch: RegExpMatchArray | null,
  aiModelMatch: RegExpMatchArray | null
): 'human' | 'agent' {
  if (authorTypeMatch) {
    return authorTypeMatch[1].toLowerCase() as 'human' | 'agent';
  }
  if (aiModelMatch) {
    const model = aiModelMatch[1].trim();
    if (model.length > 0 && model.toLowerCase() !== 'n/a') {
      return 'agent';
    }
  }
  return 'human';
}

/**
 * Parses structured AI-SDLC git trailers from a commit message.
 */
export function resolveTrailerOrScope(match: RegExpMatchArray | null, text: string, fallbackRegex: RegExp): string | undefined {
  const trimmed = match ? match[1].trim() : '';
  if (trimmed) return trimmed;
  const subMatch = text.match(fallbackRegex);
  return subMatch ? subMatch[1].toUpperCase() : undefined;
}

/**
 * Parses structured AI-SDLC git trailers from a commit message.
 */
export function parseCommitTrailers(rawMessage: string): CommitTrailers {
  const text = rawMessage || '';
  const authorTypeMatch = text.match(TRAILER_REGEXES.authorType);
  const aiModelMatch = text.match(TRAILER_REGEXES.aiModel);
  const authorType = resolveAuthorType(authorTypeMatch, aiModelMatch);
  const rawModel = aiModelMatch ? aiModelMatch[1].trim() : undefined;
  const aiModel = rawModel && rawModel.toLowerCase() !== 'n/a' ? rawModel : undefined;
  const effortMatch = text.match(TRAILER_REGEXES.reasoningEffort);
  const reasoningEffort = normalizeReasoningEffort(effortMatch ? effortMatch[1] : undefined);
  const escMatch = text.match(TRAILER_REGEXES.escalationTarget);
  const escalationTarget = escMatch ? (escMatch[1].toUpperCase() as 'ARCHITECTURE' | 'PRODUCT') : undefined;

  return {
    taskId: resolveTrailerOrScope(text.match(TRAILER_REGEXES.taskId), text, /\b(TSK-[0-9A-Za-z_-]+)\b/i),
    parentRef: resolveTrailerOrScope(text.match(TRAILER_REGEXES.parentRef), text, /\b((?:CHG|FEAT|BUG|FIX|PATCH)-[0-9A-Za-z_-]+)\b/i),
    authorType,
    aiModel,
    reasoningEffort,
    escalationTarget,
    promptTokens: parseTrailerInt(text.match(TRAILER_REGEXES.promptTokens)),
    completionTokens: parseTrailerInt(text.match(TRAILER_REGEXES.completionTokens)),
    activeTimeSeconds: parseTrailerInt(text.match(TRAILER_REGEXES.activeTimeSeconds)),
  };
}

/**
 * Formats structured git trailers into text suitable for git interpret-trailers.
 */
export function formatCommitTrailers(trailers: Partial<CommitTrailers>): string {
  const lines: string[] = [];
  if (trailers.taskId) lines.push(`Task-ID: ${trailers.taskId}`);
  if (trailers.parentRef) lines.push(`Parent-Ref: ${trailers.parentRef}`);
  lines.push(`Author-Type: ${trailers.authorType || 'human'}`);
  lines.push(`AI-Model: ${trailers.aiModel || 'n/a'}`);
  const normalizedEffort = normalizeReasoningEffort(trailers.reasoningEffort);
  if (normalizedEffort) lines.push(`AI-Reasoning-Effort: ${normalizedEffort}`);
  if (trailers.escalationTarget) lines.push(`Escalation-Target: ${String(trailers.escalationTarget).trim().toUpperCase()}`);
  lines.push(`Prompt-Tokens: ${trailers.promptTokens ?? 0}`);
  lines.push(`Completion-Tokens: ${trailers.completionTokens ?? 0}`);
  lines.push(`Active-Time-Seconds: ${trailers.activeTimeSeconds ?? 0}`);
  return lines.join('\n');
}

export interface ParsedCommitChunk {
  header: string;
  body: string;
  numstatLines: string[];
}

export function parseRawLogChunks(rawLog: string): ParsedCommitChunk[] {
  const rawCommits = rawLog.split('---AI_SDLC_COMMIT---').filter((c) => c.trim().length > 0);
  const chunks: ParsedCommitChunk[] = [];

  for (const raw of rawCommits) {
    const endBodyIdx = raw.indexOf('---AI_SDLC_BODY_END---');
    if (endBodyIdx === -1) continue;

    const beforeEnd = raw.slice(0, endBodyIdx).trimStart();
    const afterEnd = raw.slice(endBodyIdx + '---AI_SDLC_BODY_END---'.length);

    const firstNewline = beforeEnd.indexOf('\n');
    const header = (firstNewline === -1 ? beforeEnd : beforeEnd.slice(0, firstNewline)).replace(/\r$/, '');
    const body = firstNewline === -1 ? '' : beforeEnd.slice(firstNewline + 1);

    const numstatLines = afterEnd.split('\n').filter((l) => /^(?:\d+|-)\s+(?:\d+|-)\s+/.test(l.trim()));
    chunks.push({ header, body, numstatLines });
  }

  return chunks;
}

export function sumNumstatLines(lines: string[]): { added: number; deleted: number; files: string[] } {
  let added = 0;
  let deleted = 0;
  const files: string[] = [];
  for (const line of lines) {
    const clean = line.replace(/\r$/, '').trimStart();
    const match = clean.match(/^(\d+|-)[ \t]+(\d+|-)(?:\t(.*)|[ \t]+(.*))?$/);
    if (!match) continue;
    const a = parseInt(match[1], 10);
    const d = parseInt(match[2], 10);
    if (!isNaN(a)) added += a;
    if (!isNaN(d)) deleted += d;
    const file = match[3] ?? match[4];
    if (file) files.push(file);
  }
  return { added, deleted, files };
}

export function evaluateIsBugFix(subject: string, parentRef?: string): boolean {
  if (parentRef && /^(BUG|FIX)-/i.test(parentRef)) return true;
  return /^(fix|bug)(\([^)]+\))?!?:/i.test(subject.trim());
}

export function inferAgentTrailers(trailers: CommitTrailers, linesAdded: number, linesDeleted: number): CommitTrailers {
  const res: CommitTrailers = { ...trailers };
  const linesChanged = linesAdded + linesDeleted;
  let estimated = false;

  if (res.promptTokens === 0 && res.completionTokens === 0) {
    res.completionTokens = linesChanged > 0 ? Math.max(linesAdded * 10, 50) : 0;
    res.promptTokens = linesChanged > 0 ? Math.max(2500 + linesChanged * 25, 3000) : 1000;
    estimated = true;
  }
  if (res.activeTimeSeconds === 0) {
    res.activeTimeSeconds = linesChanged > 0 ? Math.round(30 + linesChanged * 0.5) : 30;
    estimated = true;
  }
  res.isTelemetryEstimated = estimated;
  return res;
}

export function inferHumanTrailers(trailers: CommitTrailers, linesAdded: number, linesDeleted: number): CommitTrailers {
  const res: CommitTrailers = { ...trailers };
  const linesChanged = linesAdded + linesDeleted;
  let estimated = false;
  if (res.activeTimeSeconds === 0) {
    res.activeTimeSeconds = linesChanged > 0 ? Math.round(180 + linesChanged * 2) : 120;
    estimated = true;
  }
  res.isTelemetryEstimated = estimated;
  return res;
}

/**
 * Infers or estimates missing KPI metrics (tokens and active development time)
 * when not explicitly declared in commit trailers.
 */
export function inferMissingTrailers(
  trailers: CommitTrailers,
  linesAdded: number,
  linesDeleted: number
): CommitTrailers {
  return trailers.authorType === 'agent'
    ? inferAgentTrailers(trailers, linesAdded, linesDeleted)
    : inferHumanTrailers(trailers, linesAdded, linesDeleted);
}

/**
 * Resolves a git reference (branch or commit), checking common branch prefixes if not directly found.
 */
export function resolveGitRef(cwd: string, ref: string): string {
  if (!ref || ref === 'HEAD') return ref;
  const candidates = [
    ref,
    `feat/${ref}`,
    `release/${ref}`,
    `bug/${ref}`,
    `task/${ref}`,
    `origin/${ref}`,
    `origin/feat/${ref}`,
    `origin/release/${ref}`,
    `origin/bug/${ref}`,
  ];
  for (const cand of candidates) {
    try {
      execFileSync('git', ['rev-parse', '--verify', '--quiet', cand], {
        cwd,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      return cand;
    } catch {
      // try next candidate
    }
  }
  return ref;
}

export function fetchGitLogOutput(cwd: string, baseRef: string, headRef: string, format: string): string {
  const rangeArg = baseRef ? `${baseRef}..${headRef}` : headRef;
  try {
    return execFileSync('git', ['log', rangeArg, `--format=${format}`, '--numstat'], {
      cwd,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch {
    if (baseRef && !baseRef.includes('/')) {
      try {
        return execFileSync('git', ['log', `origin/${baseRef}..${headRef}`, `--format=${format}`, `--numstat`], {
          cwd,
          encoding: 'utf-8',
          stdio: ['pipe', 'pipe', 'pipe'],
        });
      } catch {
        return '';
      }
    }
    return '';
  }
}

export function buildCommitKpiRecord(chunk: ParsedCommitChunk): CommitKpiRecord | null {
  const fields = chunk.header.split('\x1f');
  if (fields.length < 5) return null;

  const rawTrailers = parseCommitTrailers(chunk.body);
  const { added, deleted, files } = sumNumstatLines(chunk.numstatLines);
  const trailers = inferMissingTrailers(rawTrailers, added, deleted);

  return {
    sha: fields[0],
    authorName: fields[1],
    authorEmail: fields[2],
    date: fields[3],
    subject: fields[4],
    trailers,
    linesAdded: added,
    linesDeleted: deleted,
    isBugFix: evaluateIsBugFix(fields[4], trailers.parentRef),
    touchedFiles: files,
  };
}

/**
 * Extracts all commit records and their KPIs in a git revision range (e.g. main..HEAD).
 */
export function extractCommitKpisFromRange(
  baseRef: string,
  headRef: string = 'HEAD',
  options: { cwd?: string } = {}
): CommitKpiRecord[] {
  const cwd = options.cwd || process.cwd();
  const resolvedBase = resolveGitRef(cwd, baseRef);
  const resolvedHead = resolveGitRef(cwd, headRef);
  const format = '---AI_SDLC_COMMIT---%n%H%x1f%an%x1f%ae%x1f%aI%x1f%s%n%B%n---AI_SDLC_BODY_END---';
  const rawOutput = fetchGitLogOutput(cwd, resolvedBase, resolvedHead, format);
  if (!rawOutput) return [];

  const chunks = parseRawLogChunks(rawOutput);
  const records: CommitKpiRecord[] = [];
  for (const chunk of chunks) {
    const rec = buildCommitKpiRecord(chunk);
    if (rec) records.push(rec);
  }
  return records;
}

/**
 * Extracts all commit records and their KPIs across the entire repository (git log --all).
 */
export function extractAllRepoCommitKpis(options: { cwd?: string } = {}): CommitKpiRecord[] {
  const cwd = options.cwd || process.cwd();
  const format = '---AI_SDLC_COMMIT---%n%H%x1f%an%x1f%ae%x1f%aI%x1f%s%n%B%n---AI_SDLC_BODY_END---';
  let rawOutput = '';
  try {
    rawOutput = execFileSync('git', ['log', '--all', `--format=${format}`, '--numstat'], {
      cwd,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    });
  } catch {
    return [];
  }
  if (!rawOutput) return [];

  const chunks = parseRawLogChunks(rawOutput);
  const records: CommitKpiRecord[] = [];
  for (const chunk of chunks) {
    const rec = buildCommitKpiRecord(chunk);
    if (rec) records.push(rec);
  }
  return records;
}
