import * as fs from 'fs';
import * as path from 'path';
/**
 * AI-SDLC: Release Consolidated KPIs & Defect Attribution Engine
 */

import { execFileSync } from 'child_process';
import { CommitKpiRecord, extractCommitKpisFromRange, resolveGitRef } from '../git/trailers.js';
import { TaskKpiSummary } from '../types/index.js';
import { accumulateEscalationSummary, accumulateTaskSummaries, EscalationKpiSummary } from './pr-kpis.js';

export interface ModelDefectStats {
  authorOrModel: string;
  isAgent: boolean;
  commits: number;
  linesAdded: number;
  linesDeleted: number;
  klocProduced: number;
  bugsInjected: number;
  defectInjectionRate: number;
  totalTimeSeconds: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export interface BugRecordSummary {
  sha: string;
  subject: string;
  author: string;
  parentRef?: string;
  timeSeconds: number;
  tokens: number;
}

export interface ReleaseKpiReport {
  releaseBranch: string;
  baseBranch: string;
  generatedAt: string;
  totalCommits: number;
  totalLinesAdded: number;
  totalLinesDeleted: number;
  totalKloc: number;
  totalBugs: number;
  globalDefectDensity: number;
  totalTimeSeconds: number;
  totalTokens: number;
  totalCostUsd: number;
  reworkTimeSeconds: number;
  reworkTokens: number;
  reworkCostUsd: number;
  reworkTimePercent: number;
  reworkTokensPercent: number;
  reworkCostPercent: number;
  authorStats: ModelDefectStats[];
  bugList: BugRecordSummary[];
  taskReworkStats?: TaskKpiSummary[];
  escalationSummary?: EscalationKpiSummary;
}

function calculateCost(prompt: number, completion: number): number {
  const promptCost = (prompt / 1_000_000) * 3.0;
  const completionCost = (completion / 1_000_000) * 15.0;
  return Math.round((promptCost + completionCost) * 10000) / 10000;
}

function resolveAuthorKey(record: CommitKpiRecord): { key: string; isAgent: boolean } {
  if (record.trailers.authorType === 'agent') {
    return { key: record.trailers.aiModel || 'agent-generic', isAgent: true };
  }
  return { key: `Human (${record.authorName || 'developer'})`, isAgent: false };
}

function createEmptyModelStats(key: string, isAgent: boolean): ModelDefectStats {
  return {
    authorOrModel: key,
    isAgent,
    commits: 0,
    linesAdded: 0,
    linesDeleted: 0,
    klocProduced: 0,
    bugsInjected: 0,
    defectInjectionRate: 0,
    totalTimeSeconds: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
  };
}

interface CommitTotals {
  linesAdded: number;
  linesDeleted: number;
  time: number;
  tokens: number;
  reworkTime: number;
  reworkTokens: number;
}

function updateAuthorStat(stat: ModelDefectStats, record: CommitKpiRecord, tokens: number): void {
  stat.commits += 1;
  stat.linesAdded += record.linesAdded;
  stat.linesDeleted += record.linesDeleted;
  stat.totalTimeSeconds += record.trailers.activeTimeSeconds;
  stat.totalTokens += tokens;
}

function recordBugFix(
  record: CommitKpiRecord,
  key: string,
  tokens: number,
  stat: ModelDefectStats,
  bugList: BugRecordSummary[],
  totals: CommitTotals
): void {
  stat.bugsInjected += 1;
  totals.reworkTime += record.trailers.activeTimeSeconds;
  totals.reworkTokens += tokens;
  bugList.push({
    sha: record.sha.slice(0, 8),
    subject: record.subject,
    author: key,
    parentRef: record.trailers.parentRef,
    timeSeconds: record.trailers.activeTimeSeconds,
    tokens,
  });
}

function processSingleCommit(
  record: CommitKpiRecord,
  statsMap: Record<string, ModelDefectStats>,
  bugList: BugRecordSummary[],
  totals: CommitTotals
): void {
  const { key, isAgent } = resolveAuthorKey(record);
  if (!statsMap[key]) {
    statsMap[key] = createEmptyModelStats(key, isAgent);
  }
  const stat = statsMap[key];
  const tokens = record.trailers.promptTokens + record.trailers.completionTokens;
  updateAuthorStat(stat, record, tokens);

  totals.linesAdded += record.linesAdded;
  totals.linesDeleted += record.linesDeleted;
  totals.time += record.trailers.activeTimeSeconds;
  totals.tokens += tokens;

  if (record.isBugFix) {
    recordBugFix(record, key, tokens, stat, bugList, totals);
  }
}

function finalizeAuthorStats(statsMap: Record<string, ModelDefectStats>): ModelDefectStats[] {
  return Object.values(statsMap).map((stat) => {
    stat.klocProduced = Math.round(((stat.linesAdded + stat.linesDeleted) / 1000) * 100) / 100;
    stat.defectInjectionRate = stat.klocProduced > 0
      ? Math.round((stat.bugsInjected / stat.klocProduced) * 100) / 100
      : stat.bugsInjected;
    stat.estimatedCostUsd = calculateCost(stat.totalTokens * 0.8, stat.totalTokens * 0.2);
    return stat;
  });
}

function computeReworkRatios(totalTime: number, totalTokens: number, totalCost: number, reworkTime: number, reworkTokens: number, reworkCost: number) {
  return {
    timePercent: totalTime > 0 ? Math.round((reworkTime / totalTime) * 10000) / 100 : 0,
    tokensPercent: totalTokens > 0 ? Math.round((reworkTokens / totalTokens) * 10000) / 100 : 0,
    costPercent: totalCost > 0 ? Math.round((reworkCost / totalCost) * 10000) / 100 : 0,
  };
}

/**
 * Resolves an intelligent baseline for a release branch when not explicitly specified
 * or when release and base branches collide (e.g. evaluating canonical 'main').
 */
export function resolveReleaseBaseBranch(
  release: string,
  explicitBase?: string,
  options: { cwd?: string } = {}
): string {
  const cwd = options.cwd || process.cwd();
  if (explicitBase && explicitBase !== release) {
    return explicitBase;
  }

  // If the target release is not 'main'/'master', 'main' is the natural base
  if (release !== 'main' && release !== 'master') {
    return 'main';
  }

  // If evaluating 'main', try to resolve the previous tag
  try {
    const lastTag = execFileSync('git', ['describe', '--tags', '--abbrev=0', `${release}^`], {
      cwd,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
    if (lastTag) return lastTag;
  } catch {
    // No previous tags reachable
  }

  // Fallback to initial root commit
  try {
    const rootSha = execFileSync('git', ['rev-list', '--max-parents=0', release], {
      cwd,
      encoding: 'utf-8',
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim().split('\n')[0];
    if (rootSha) return rootSha;
  } catch {
    // Git error fallback
  }

  return release;
}

/**
 * Aggregates all commits in a release branch relative to base (e.g. main..release/vX.Y.Z).
 */
function assembleReleaseReport(
  refs: { release: string; base: string; commitCount: number },
  totals: CommitTotals,
  costs: { totalCost: number; reworkCost: number; ratios: ReturnType<typeof computeReworkRatios> },
  stats: { authorStats: ModelDefectStats[]; bugList: BugRecordSummary[]; taskMap: Record<string, TaskKpiSummary>; totalKloc: number; globalDefectDensity: number; escalationSummary?: EscalationKpiSummary }
): ReleaseKpiReport {
  return {
    releaseBranch: refs.release,
    baseBranch: refs.base,
    generatedAt: new Date().toISOString(),
    totalCommits: refs.commitCount,
    totalLinesAdded: totals.linesAdded,
    totalLinesDeleted: totals.linesDeleted,
    totalKloc: stats.totalKloc,
    totalBugs: stats.bugList.length,
    globalDefectDensity: stats.globalDefectDensity,
    totalTimeSeconds: totals.time,
    totalTokens: totals.tokens,
    totalCostUsd: costs.totalCost,
    reworkTimeSeconds: totals.reworkTime,
    reworkTokens: totals.reworkTokens,
    reworkCostUsd: costs.reworkCost,
    reworkTimePercent: costs.ratios.timePercent,
    reworkTokensPercent: costs.ratios.tokensPercent,
    reworkCostPercent: costs.ratios.costPercent,
    authorStats: stats.authorStats,
    bugList: stats.bugList,
    taskReworkStats: Object.values(stats.taskMap),
    escalationSummary: stats.escalationSummary,
  };
}

/**
 * Aggregates all commits in a release branch relative to base (e.g. main..release/vX.Y.Z).
 */
export function aggregateReleaseKpis(
  releaseBranch: string,
  baseBranch?: string,
  options: { cwd?: string } = {}
): ReleaseKpiReport {
  const cwd = options.cwd || process.cwd();
  const effectiveBase = resolveReleaseBaseBranch(releaseBranch, baseBranch, { cwd });
  const resolvedRelease = resolveGitRef(cwd, releaseBranch);
  const resolvedBase = resolveGitRef(cwd, effectiveBase);
  const records = extractCommitKpisFromRange(resolvedBase, resolvedRelease, options);
  const statsMap: Record<string, ModelDefectStats> = {};
  const bugList: BugRecordSummary[] = [];
  const totals: CommitTotals = { linesAdded: 0, linesDeleted: 0, time: 0, tokens: 0, reworkTime: 0, reworkTokens: 0 };

  for (const record of records) {
    processSingleCommit(record, statsMap, bugList, totals);
  }

  const authorStats = finalizeAuthorStats(statsMap);
  const totalKloc = Math.round(((totals.linesAdded + totals.linesDeleted) / 1000) * 100) / 100;
  const globalDefectDensity = totalKloc > 0 ? Math.round((bugList.length / totalKloc) * 100) / 100 : bugList.length;
  const totalCost = calculateCost(totals.tokens * 0.8, totals.tokens * 0.2);
  const reworkCost = calculateCost(totals.reworkTokens * 0.8, totals.reworkTokens * 0.2);
  const ratios = computeReworkRatios(totals.time, totals.tokens, totalCost, totals.reworkTime, totals.reworkTokens, reworkCost);
  const taskMap = accumulateTaskSummaries(records);
  const escalationSummary = accumulateEscalationSummary(records);

  return assembleReleaseReport(
    { release: resolvedRelease, base: resolvedBase, commitCount: records.length },
    totals,
    { totalCost, reworkCost, ratios },
    { authorStats, bugList, taskMap, totalKloc, globalDefectDensity, escalationSummary }
  );
}

function formatHours(seconds: number): string {
  const hours = (seconds / 3600).toFixed(1);
  return `${hours}h (${Math.round(seconds / 60)} min)`;
}

/**
 * Formats the Release KPI Report into standardized Markdown documentation.
 */
function buildTaskReworkSection(taskReworkStats?: TaskKpiSummary[]): string[] {
  if (!taskReworkStats || taskReworkStats.length === 0) return [];
  const rows = taskReworkStats.map((t) => {
    const status = t.isFirstTimeRight
      ? '✔ First-Time-Right'
      : `⚠ ${t.fixCommits} fix commit${t.fixCommits === 1 ? '' : 's'}`;
    return `| \`${t.taskId}\` | ${t.commits} (${t.fixCommits} fix) | +${t.linesAdded} / -${t.linesDeleted} | ${t.codeChurnPercent}% | ${t.reworkTokensPercent}% | ${t.reworkTimePercent}% | ${status} |`;
  });

  return [
    '',
    '## 4. Granular Rework & Code Churn Breakdown per Task (TSK-*)',
    '',
    '| Task ID | Commits (Total / Fix) | Lines (+ / -) | Code Churn % | Rework Tokens % | Rework Time % | Status |',
    '| :--- | :---: | :---: | :---: | :---: | :---: | :---: |',
    ...rows,
  ];
}

function buildReworkMetricsSection(report: ReleaseKpiReport): string[] {
  const esc = report.escalationSummary;
  const escRatio = esc && report.totalTokens > 0 ? `${Math.round((esc.reworkTokens / report.totalTokens) * 10000) / 100}%` : '0%';
  const escalationRow =
    esc && esc.total > 0
      ? [
          `| **Upstream Escalations** | ${esc.total} (Arch: ${esc.architecture}, Prod: ${esc.product}) — ${esc.reworkTokens.toLocaleString('en-US')} tokens / ${formatHours(esc.reworkTimeSeconds)} | ${report.totalTokens.toLocaleString('en-US')} tokens | **${escRatio}** |`,
        ]
      : [];
  return [
    '## 3. Rework Metrics & Cost of Defect Remediation',
    '',
    '| Rework Dimension | Absolute Rework | Total Release Value | Rework Ratio (%) |',
    '| :--- | :---: | :---: | :---: |',
    `| **Rework Engineering Time** | ${formatHours(report.reworkTimeSeconds)} | ${formatHours(report.totalTimeSeconds)} | **${report.reworkTimePercent}%** |`,
    `| **Rework Token Consumption** | ${report.reworkTokens.toLocaleString('en-US')} tokens | ${report.totalTokens.toLocaleString('en-US')} tokens | **${report.reworkTokensPercent}%** |`,
    `| **Estimated Rework Cost (USD)** | $${report.reworkCostUsd.toFixed(2)} | $${report.totalCostUsd.toFixed(2)} | **${report.reworkCostPercent}%** |`,
    ...escalationRow,
  ];
}

/**
 * Formats the Release KPI Report into standardized Markdown documentation.
 */
export function formatReleaseKpiMarkdown(report: ReleaseKpiReport): string {
  const authorRows = report.authorStats.map((stat) => {
    return `| **${stat.authorOrModel}** | ${stat.commits} | ${stat.klocProduced} | ${stat.bugsInjected} | **${stat.defectInjectionRate}** | ${formatHours(stat.totalTimeSeconds)} | ${stat.totalTokens.toLocaleString('en-US')} | $${stat.estimatedCostUsd.toFixed(2)} |`;
  });

  const bugRows = report.bugList.length > 0
    ? report.bugList.map((b) => `| \`${b.sha}\` | ${b.subject} | ${b.author} | ${b.parentRef || 'N/A'} | ${Math.round(b.timeSeconds / 60)} min | ${b.tokens.toLocaleString('en-US')} |`)
    : ['| — | *No defects detected in this cycle* | — | — | 0 min | 0 |'];

  return [
    `# 📈 Consolidated Release KPI Report: \`${report.releaseBranch}\``,
    '',
    `> **Baseline:** \`${report.baseBranch}\` ➔ \`${report.releaseBranch}\``,
    `> **Audit Date:** ${report.generatedAt}`,
    `> **Total Volume:** ${report.totalCommits} commits | ${report.totalKloc} KLoC (+${report.totalLinesAdded} / -${report.totalLinesDeleted})`,
    `> **Global Defect Density:** **${report.globalDefectDensity} bugs / KLoC** (${report.totalBugs} confirmed bugs)`,
    '',
    '---',
    '',
    '## 1. Authorship Distribution, Volume, and Defect Injection Rate (DIR)',
    '',
    '| Entity / Model | Commits | KLoC | Bugs | DIR (Bugs/KLoC) | Total Time | Tokens | Est. Cost ($) |',
    '| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |',
    ...authorRows,
    `| **TOTAL RELEASE** | **${report.totalCommits}** | **${report.totalKloc}** | **${report.totalBugs}** | **${report.globalDefectDensity}** | **${formatHours(report.totalTimeSeconds)}** | **${report.totalTokens.toLocaleString('en-US')}** | **$${report.totalCostUsd.toFixed(2)} USD** |`,
    '',
    '## 2. Injected Defects Catalog & Root Cause Traceability',
    '',
    '| Commit SHA | Defect Subject / Description | Injected By | Parent Feature | Remediation Time | Rework Tokens |',
    '| :--- | :--- | :---: | :---: | :---: | :---: |',
    ...bugRows,
    '',
    ...buildReworkMetricsSection(report),
    ...buildTaskReworkSection(report.taskReworkStats),
    '',
    '---',
    '*Report dynamically generated by AI-SDLC KPI & Release Governance Engine.*',
  ].join('\n');
}

/**
 * Writes the release KPI report to reports/releases/ as Markdown and JSON.
 */
export function writeReleaseKpiReport(
  report: ReleaseKpiReport,
  options: { outputDir?: string; rootDir?: string } = {}
): { markdownPath: string; jsonPath: string } {
  const root =
    options.outputDir ||
    (options.rootDir ? path.join(options.rootDir, 'reports', 'releases') : path.join(process.cwd(), 'reports', 'releases'));
  if (!fs.existsSync(root)) {
    fs.mkdirSync(root, { recursive: true });
  }

  const cleanBranchName = report.releaseBranch.replace(/[^a-zA-Z0-9.-]/g, '_');
  const mdPath = path.join(root, `RELEASE_KPIS_${cleanBranchName}.md`);
  const jsonPath = path.join(root, `release_${cleanBranchName}.kpis.json`);

  const mdContent = formatReleaseKpiMarkdown(report);
  fs.writeFileSync(mdPath, mdContent, 'utf-8');
  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf-8');

  return { markdownPath: mdPath, jsonPath };
}
