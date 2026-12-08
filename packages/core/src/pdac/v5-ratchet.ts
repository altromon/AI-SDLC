/**
 * AI-SDLC: Immutable Shrink-Only v5 Ratchet Evaluator
 * Cites: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET, SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT, TSK-083-05
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';

export const LEGACY_PDAC_V5_COMPILED_IDS: ReadonlySet<string> = new Set([
  'ACT-001',
  'FR-001',
  'QR-001',
  'UC-001',
  'BR-001',
  'TERM-001',
  'BC-001',
  'JRN-001',
]);

export interface RatchetViolation {
  code: string;
  id?: string;
  message: string;
}

export interface PdacV5RatchetResult {
  valid: boolean;
  ratchetViolations: RatchetViolation[];
  exemptCount: number;
}

function readGitBaseRatchetIds(rootDir: string): Set<string> | null {
  for (const ref of ['origin/main:specs/product/pdac-v5-ratchet.json', 'HEAD:specs/product/pdac-v5-ratchet.json']) {
    try {
      const raw = execFileSync('git', ['show', ref], {
        cwd: rootDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      const parsed = JSON.parse(raw) as { exemptions?: string[] };
      if (Array.isArray(parsed.exemptions)) return new Set(parsed.exemptions);
    } catch {
      // Base ref not available; continue
    }
  }
  return null;
}

/**
 * Evaluates specs/product/pdac-v5-ratchet.json against the compiled ReadonlySet and Git-base subset invariant.
 */
export function evaluatePdacV5Ratchet(options: { rootDir?: string } = {}): PdacV5RatchetResult {
  const rootDir = options.rootDir || process.cwd();
  const ratchetPath = path.join(rootDir, 'specs', 'product', 'pdac-v5-ratchet.json');
  if (!fs.existsSync(ratchetPath)) {
    return { valid: true, ratchetViolations: [], exemptCount: 0 };
  }

  let parsed: { exemptions?: unknown };
  try {
    parsed = JSON.parse(fs.readFileSync(ratchetPath, 'utf8')) as { exemptions?: unknown };
  } catch {
    return { valid: false, ratchetViolations: [{ code: 'RATCHET001', message: 'Malformed pdac-v5-ratchet.json' }], exemptCount: 0 };
  }

  const exemptions = Array.isArray(parsed.exemptions) ? parsed.exemptions.map(String) : [];
  const violations: RatchetViolation[] = [];
  for (const id of exemptions) {
    if (!LEGACY_PDAC_V5_COMPILED_IDS.has(id)) {
      violations.push({ code: 'RATCHET002', id, message: `ID '${id}' is not in compiled pre-CHG-083 ReadonlySet` });
    }
  }
  const baseIds = readGitBaseRatchetIds(rootDir);
  if (baseIds) {
    for (const id of exemptions) {
      if (!baseIds.has(id)) {
        violations.push({ code: 'RATCHET003', id, message: `Ratchet expansion detected: '${id}' not in Git base` });
      }
    }
  }
  return { valid: violations.length === 0, ratchetViolations: violations, exemptCount: exemptions.length };
}
