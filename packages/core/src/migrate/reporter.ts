/**
 * MigrationReporter: Terminal and JSON Formatting for Migration Reports
 * Cites: CMP-053-MIGRATE-ENGINE, FR-053-CLI-MIGRATE-001
 */

import type { IMigrationReporter, MigrationResult } from '../types/migrate.js';

export function formatReportDetails(details: MigrationResult['details']): string[] {
  if (details.length === 0) return [];
  const lines = ['\nDetails:'];
  for (const item of details) {
    lines.push(`  [${item.status}] ${item.file}${item.message ? ` - ${item.message}` : ''}`);
  }
  return lines;
}

export class MigrationReporter implements IMigrationReporter {
  public formatTerminal(result: MigrationResult): string {
    const lines: string[] = [
      '=== AI-SDLC Migration Report ===',
      `Status: ${result.success ? 'SUCCESS' : 'FAILED'} (Exit Code: ${result.exitCode})`,
    ];
    if (result.lifecycleState) lines.push(`Lifecycle State: ${result.lifecycleState}`);
    lines.push(
      'Summary:',
      `  - Up to date: ${result.summary.upToDate}`,
      `  - Clean updated: ${result.summary.cleanUpdated}`,
      `  - Local overrides preserved: ${result.summary.overridesPreserved}`,
      `  - Conflicts: ${result.summary.conflicts}`,
    );
    if (result.backupPath) lines.push(`Backup Location: ${result.backupPath}`);
    lines.push(...formatReportDetails(result.details));
    return lines.join('\n');
  }

  public formatJson(result: MigrationResult): string {
    return JSON.stringify(result, null, 2);
  }
}
