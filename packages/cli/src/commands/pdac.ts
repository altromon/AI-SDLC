/**
 * CLI Handler: aisdlc pdac recite [target]
 * Cites: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE, SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD, TSK-083-03
 */

import pc from 'picocolors';
import { recitePdacCitations } from '@aisdlc/core';

export interface PdacReciteCliOptions {
  root?: string;
  dryRun?: boolean;
  json?: boolean;
}

/**
 * Executes explicit PDaC citation digest recalculation (`aisdlc pdac recite [target]`).
 */
export function runPdacRecite(target: string | undefined, opts: PdacReciteCliOptions = {}): number {
  const rootDir = opts.root || process.cwd();
  const result = recitePdacCitations({
    rootDir,
    targetPath: target,
    dryRun: Boolean(opts.dryRun),
  });

  if (opts.json) {
    console.log(JSON.stringify(result, null, 2));
    return result.exitCode;
  }

  if (!result.success) {
    console.error(pc.red(`[ERROR] ${result.error ?? 'PDaC recite failed.'}`));
    return result.exitCode;
  }

  const mode = opts.dryRun ? ' (dry-run)' : '';
  console.log(
    pc.green(
      `[OK] Recited ${result.syncedCount} PDaC digest(s) across ${result.updatedFiles.length} file(s)${mode}.`
    )
  );
  return result.exitCode;
}
