/**
 * CLI Handler: aisdlc pr sync
 * Cites: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE, LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
 */

import * as fs from 'node:fs';
import pc from 'picocolors';
import {
  PrLifecycleValidationError,
  formatPrLifecycleMarkdown,
  injectLifecycleIntoPrBody,
  resolveActivePrLifecycleState,
  syncPrLifecycleFile,
  type PrCheckpointStatus,
  type PrLifecyclePhaseId,
  type PrLifecycleState,
  type PrLifecycleSyncOptions,
  type PrLifecycleSyncResult,
} from '@aisdlc/core';

export interface PrSyncCliOptions {
  change?: string;
  phase?: string;
  task?: string;
  checkpoint1?: string;
  checkpoint2?: string;
  nextRole?: string;
  branch?: string;
  stdin?: boolean;
  updateFile?: string;
  file?: string;
  json?: boolean;
  root?: string;
}

export function resolveTargetFileOption(options: PrSyncCliOptions): string | undefined {
  if (options.stdin && (options.updateFile || options.file)) {
    throw new PrLifecycleValidationError(
      'INVALID_OPTION',
      'Cannot combine --stdin with --update-file or --file.'
    );
  }
  if (options.updateFile && options.file && options.updateFile !== options.file) {
    throw new PrLifecycleValidationError(
      'INVALID_OPTION',
      'Conflicting values provided for --update-file and --file.'
    );
  }
  return options.updateFile ?? options.file;
}

export function buildPrSyncOptions(options: PrSyncCliOptions): PrLifecycleSyncOptions {
  return {
    change: options.change,
    phase: options.phase as PrLifecyclePhaseId | undefined,
    task: options.task,
    checkpoint1: options.checkpoint1 as PrCheckpointStatus | undefined,
    checkpoint2: options.checkpoint2 as PrCheckpointStatus | undefined,
    nextRole: options.nextRole,
    branch: options.branch,
  };
}

export function emitFilePrSync(
  rootDir: string,
  targetFile: string,
  state: PrLifecycleState,
  asJson: boolean
): void {
  const result = syncPrLifecycleFile(rootDir, targetFile, state);
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const verb = result.changed ? 'UPDATED' : 'UNCHANGED';
  console.log(pc.green(`✔ [${verb}] PR lifecycle block synchronized in '${targetFile}'.`));
}

export function emitStdinPrSync(state: PrLifecycleState, markdown: string, asJson: boolean): void {
  const stdinBody = fs.readFileSync(0, 'utf-8');
  const adapted = stdinBody.includes('\r\n') ? markdown.replace(/\n/g, '\r\n') : markdown;
  const merged = injectLifecycleIntoPrBody(stdinBody, adapted);
  if (!asJson) {
    process.stdout.write(merged);
    return;
  }
  const result: PrLifecycleSyncResult = {
    state,
    lifecycleState: 'PR-LIFECYCLE-SYNCED',
    markdown: merged,
    changed: merged !== stdinBody,
  };
  console.log(JSON.stringify(result, null, 2));
}

export function emitPrSyncOutput(
  rootDir: string,
  targetFile: string | undefined,
  state: PrLifecycleState,
  options: PrSyncCliOptions
): void {
  const asJson = Boolean(options.json);
  if (targetFile) {
    emitFilePrSync(rootDir, targetFile, state, asJson);
    return;
  }
  const markdown = formatPrLifecycleMarkdown(state);
  if (options.stdin) {
    emitStdinPrSync(state, markdown, asJson);
    return;
  }
  const result: PrLifecycleSyncResult = { state, lifecycleState: 'PR-LIFECYCLE-SYNCED', markdown, changed: false };
  console.log(asJson ? JSON.stringify(result, null, 2) : markdown);
}

export function reportPrSyncError(err: unknown): void {
  if (err instanceof PrLifecycleValidationError) {
    console.error(pc.red(`✖ [${err.lifecycleState}] (${err.code}): ${err.message}`));
    return;
  }
  const msg = err instanceof Error ? err.message : String(err);
  console.error(pc.red(`✖ [PR-LIFECYCLE-BLOCKED]: ${msg}`));
}

export function runPrSync(options: PrSyncCliOptions): boolean {
  const rootDir = options.root || process.cwd();
  try {
    const targetFile = resolveTargetFileOption(options);
    const state = resolveActivePrLifecycleState(rootDir, buildPrSyncOptions(options));
    emitPrSyncOutput(rootDir, targetFile, state, options);
    return true;
  } catch (err: unknown) {
    reportPrSyncError(err);
    return false;
  }
}
