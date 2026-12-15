/**
 * AI-SDLC: Bilingual Section Validator, Fence/Comment Stripper & SB Clause Guard
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-02
 */

import type { PdacDiagnostic } from './diagnostics.js';

export interface BilingualHeadingSpec {
  en: readonly string[];
  es: readonly string[];
}

export const BILINGUAL_SECTIONS_TABLE: Record<string, BilingualHeadingSpec> = {
  actor: { en: ['Role', 'Responsibilities'], es: ['Rol', 'Responsabilidades'] },
  journey: { en: ['Goal', 'Steps'], es: ['Objetivo', 'Pasos'] },
  'use-case': { en: ['Summary', 'Main Flow'], es: ['Resumen', 'Flujo Principal'] },
  'business-rule': { en: ['Rule', 'Rationale'], es: ['Regla', 'Justificación'] },
  'domain-term': { en: ['Definition', 'Distinguish From', 'Usage'], es: ['Definición', 'Diferenciar De', 'Uso'] },
  'bounded-context': { en: ['Purpose', 'Boundaries'], es: ['Propósito', 'Límites'] },
  'functional-requirement': { en: ['Requirement', 'Rationale'], es: ['Requisito', 'Justificación'] },
  'quality-requirement': { en: ['Requirement', 'Rationale'], es: ['Requisito', 'Justificación'] },
  constraint: { en: ['Constraint', 'Rationale'], es: ['Restricción', 'Justificación'] },
  'structured-behaviour': { en: ['Intent', 'Boundaries'], es: ['Intención', 'Límites'] },
  'domain-lifecycle': {
    en: ['Purpose', 'Invariants', 'State Semantics', 'Transition Semantics', 'Boundaries'],
    es: ['Propósito', 'Invariantes', 'Semántica de Estados', 'Semántica de Transiciones', 'Límites'],
  },
  'security-requirement': { en: ['Requirement', 'Rationale'], es: ['Requisito', 'Justificación'] },
  'privacy-requirement': { en: ['Requirement', 'Rationale'], es: ['Requisito', 'Justificación'] },
  'product-change': { en: ['Summary', 'Impact'], es: ['Resumen', 'Impacto'] },
};

const SB_FORBIDDEN_PREFIX_RE = /^(?:GIVEN|WHEN|THEN|AND|DADO|CUANDO|ENTONCES|Y|PERO)\b/i;

/**
 * Strips fenced code blocks (``` and ~~~) and HTML comments (<!-- ... -->) from Markdown.
 */
export function stripCodeFencesAndHtmlComments(md: string): string {
  const lines = md.split(/\r?\n/);
  const kept: string[] = [];
  let fenceChar: '`' | '~' | null = null;
  let fenceLen = 0;

  for (const line of lines) {
    const m = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceChar === null && m) {
      fenceChar = m[1][0] as '`' | '~';
      fenceLen = m[1].length;
      continue;
    }
    if (fenceChar !== null) {
      const closeRe = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`);
      if (closeRe.test(line)) {
        fenceChar = null;
        fenceLen = 0;
      }
      continue;
    }
    kept.push(line);
  }
  return kept.join('\n').replace(/<!--[\s\S]*?-->/g, '');
}

export function extractLevel2Headings(strippedMd: string): string[] {
  const headings: string[] = [];
  for (const line of strippedMd.split(/\r?\n/)) {
    const m = line.match(/^##\s+(.+?)\s*$/);
    if (m) headings.push(m[1]);
  }
  return headings;
}

export function isOrderedSubsequence(actual: string[], required: readonly string[]): boolean {
  let idx = 0;
  for (const h of actual) {
    if (h === required[idx]) idx++;
    if (idx === required.length) return true;
  }
  return required.length === 0;
}

export function checkSbClausePrefixes(strippedMd: string, file: string): PdacDiagnostic[] {
  const diags: PdacDiagnostic[] = [];
  const lines = strippedMd.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const clean = trimmed.replace(/^[-*+]\s+/, '');
    if (SB_FORBIDDEN_PREFIX_RE.test(clean)) {
      diags.push({
        code: 'AISDLC001',
        severity: 'error',
        file,
        line: i + 1,
        message: 'Structured behaviour clause must not start with GIVEN/WHEN/THEN/AND/DADO/CUANDO/ENTONCES/Y/PERO',
      });
    }
  }
  return diags;
}

/**
 * Validates homogeneous bilingual ## headings (PRODUCT009 / AISDLC001) and SB clause prefixes.
 */
export function validateBilingualSections(type: string, body: string, file: string): PdacDiagnostic[] {
  const spec = BILINGUAL_SECTIONS_TABLE[type];
  if (!spec) return [];

  const stripped = stripCodeFencesAndHtmlComments(body);
  const headings = extractLevel2Headings(stripped);
  const hasEn = headings.some((h) => spec.en.includes(h));
  const hasEs = headings.some((h) => spec.es.includes(h));
  const diags: PdacDiagnostic[] = [];

  if (hasEn && hasEs) {
    diags.push({
      code: 'AISDLC001',
      severity: 'error',
      file,
      message: `Mixed English and Spanish ## headings for '${type}'`,
    });
  }

  const target = hasEs && !hasEn ? spec.es : spec.en;
  if (!isOrderedSubsequence(headings, target)) {
    diags.push({
      code: 'PRODUCT009',
      severity: 'error',
      file,
      message: `Missing or out-of-order required ## headings [${target.join(', ')}]`,
    });
  }

  if (type === 'structured-behaviour') {
    diags.push(...checkSbClausePrefixes(stripped, file));
  }
  return diags;
}

export const validateDocumentSections = validateBilingualSections;

/**
 * Validates structured-behaviour clause prefixes and bilingual headings.
 */
export function validateStructuredBehaviourLanguage(body: string, file = 'unknown'): PdacDiagnostic[] {
  return validateBilingualSections('structured-behaviour', body, file);
}
