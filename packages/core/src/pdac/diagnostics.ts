/**
 * AI-SDLC: Deterministic PDaC Diagnostics, RFC 6901 JSON Pointer & Code-Point Sorting
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-02
 */

export interface PdacDiagnostic {
  code: string;
  severity: 'error' | 'warning';
  file: string;
  field?: string;
  line?: number;
  message: string;
}

/**
 * Escapes a single RFC 6901 reference token (~ -> ~0, / -> ~1).
 */
export function escapeRfc6901Token(token: string | number): string {
  return String(token).replace(/~/g, '~0').replace(/\//g, '~1');
}

/**
 * Formats an array of path segments into an RFC 6901 JSON Pointer string.
 */
export function formatRfc6901Pointer(segments: Array<string | number>): string {
  if (segments.length === 0) return '';
  return `/${segments.map(escapeRfc6901Token).join('/')}`;
}

export const toJsonPointer = formatRfc6901Pointer;

/**
 * Deterministic Unicode code-point comparison (-1, 0, 1).
 */
export function compareCodePoints(a: string, b: string): number {
  if (a === b) return 0;
  const cpsA = Array.from(a, (c) => c.codePointAt(0) ?? 0);
  const cpsB = Array.from(b, (c) => c.codePointAt(0) ?? 0);
  const len = Math.min(cpsA.length, cpsB.length);
  for (let i = 0; i < len; i++) {
    if (cpsA[i] !== cpsB[i]) return cpsA[i] < cpsB[i] ? -1 : 1;
  }
  return cpsA.length < cpsB.length ? -1 : 1;
}

export function compareDiagnostics(a: PdacDiagnostic, b: PdacDiagnostic): number {
  const byFile = compareCodePoints(a.file, b.file);
  if (byFile !== 0) return byFile;
  const byLine = (a.line ?? 0) - (b.line ?? 0);
  if (byLine !== 0) return byLine;
  const byField = compareCodePoints(a.field ?? '', b.field ?? '');
  if (byField !== 0) return byField;
  const byCode = compareCodePoints(a.code, b.code);
  return byCode !== 0 ? byCode : compareCodePoints(a.message, b.message);
}

/**
 * Deterministically sorts diagnostics by file, line, field, code, and message.
 */
export function sortDiagnostics<T extends PdacDiagnostic>(diags: T[]): T[] {
  return [...diags].sort(compareDiagnostics);
}

/**
 * Filters diagnostics to error-severity blocking items.
 */
export function blockingDiagnostics<T extends PdacDiagnostic>(diags: T[]): T[] {
  return diags.filter((d) => d.severity === 'error');
}

/**
 * Merges and deduplicates multiple diagnostic lists deterministically.
 */
export function mergeDiagnosticReports<T extends PdacDiagnostic>(...lists: T[][]): T[] {
  return dedupeDiagnostics(lists.flat());
}

/**
 * Deduplicates diagnostics after deterministic sorting.
 */
export function dedupeDiagnostics<T extends PdacDiagnostic>(diags: T[]): T[] {
  const sorted = sortDiagnostics(diags);
  const seen = new Set<string>();
  const out: T[] = [];
  for (const d of sorted) {
    const key = `${d.code}\u0000${d.file}\u0000${d.field ?? ''}\u0000${d.line ?? 0}\u0000${d.message}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(d);
    }
  }
  return out;
}
