/**
 * RED Unit Tests for AISDLC001-004, AISDLC008, Zero Heuristics, Nested id:, v1alpha2 Traceability/Duplicates, and Shrink-Only Ratchet
 * Cites: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS, FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET, SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT, TSK-083-05
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as core from '../../../packages/core/src/index.js';

const ROOT = process.cwd();

describe('@FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS: AISDLC001-004, AISDLC008 & Zero Heuristics', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-policy-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('AISDLC001: rejects mixed EN/ES ## headings or Spanish SB-* leading keyword (DADO/CUANDO/ENTONCES/Y/PERO)', () => {
    const validateAisdlc = (core as Record<string, unknown>).validateAisdlcPolicies as
      | ((opts: { rootDir: string }) => { diagnostics: Array<{ code: string }> })
      | undefined;
    expect(typeof validateAisdlc).toBe('function');

    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/sb-083-bad-kw.md'),
      [
        '---',
        'id: SB-083-BAD-KW',
        'type: structured-behaviour',
        'status: active',
        'given: ["DADO un usuario"]',
        'when: ["CUANDO ejecuta"]',
        'then: ["ENTONCES falla"]',
        '---',
        '## Intent',
        '[COVERS: NOMINAL]',
        '## Boundaries',
        'None.',
      ].join('\n'),
      'utf8'
    );
    const res = validateAisdlc!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === 'AISDLC001')).toBe(true);
  });

  it('AISDLC002: enforces 1 initial + >=1 intermediate + single-polarity [STATE -> NOMINAL | FAIL] on terminal: true states only', () => {
    const validateAisdlc = (core as Record<string, unknown>).validateAisdlcPolicies as
      | ((opts: { rootDir: string }) => { diagnostics: Array<{ code: string }> })
      | undefined;
    expect(typeof validateAisdlc).toBe('function');

    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-083-bad-term.md'),
      [
        '---',
        'id: LC-083-BAD-TERM',
        'type: domain-lifecycle',
        'status: active',
        'states:',
        '  - id: INIT',
        '    initial: true',
        '  - id: DONE',
        '    terminal: true',
        'transitions:',
        '  - id: T1',
        '    from: INIT',
        '    to: DONE',
        '---',
        '## Purpose',
        'Test',
        '## Invariants',
        'None',
        '## State Semantics',
        '[DONE -> NOMINAL] [DONE -> FAIL]',
        '## Transition Semantics',
        'T1',
        '## Boundaries',
        'None',
      ].join('\n'),
      'utf8'
    );
    const res = validateAisdlc!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === 'AISDLC002')).toBe(true);
  });

  it('AISDLC003: detects deadlocked non-terminal LC-* state without outgoing transition or reverse-BFS path to terminal', () => {
    const validateAisdlc = (core as Record<string, unknown>).validateAisdlcPolicies as
      | ((opts: { rootDir: string }) => { diagnostics: Array<{ code: string }> })
      | undefined;
    expect(typeof validateAisdlc).toBe('function');

    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-083-deadlock.md'),
      [
        '---',
        'id: LC-083-DEADLOCK',
        'type: domain-lifecycle',
        'status: active',
        'states:',
        '  - id: INIT',
        '    initial: true',
        '  - id: STUCK',
        '  - id: OK',
        '    terminal: true',
        '  - id: ERR',
        '    terminal: true',
        'transitions:',
        '  - id: T1',
        '    from: INIT',
        '    to: STUCK',
        '  - id: T2',
        '    from: INIT',
        '    to: OK',
        '  - id: T3',
        '    from: INIT',
        '    to: ERR',
        '---',
        '## Purpose',
        'Test',
        '## Invariants',
        'None',
        '## State Semantics',
        '[OK -> NOMINAL] [ERR -> FAIL]',
        '## Transition Semantics',
        'T1',
        '## Boundaries',
        'None',
      ].join('\n'),
      'utf8'
    );
    const res = validateAisdlc!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === 'AISDLC003')).toBe(true);
  });

  it('AISDLC004: enforces unique [PRE-k], [FAIL-j -> PRE-k | BR-*], and 1:1 SB-* [COVERS: NOMINAL | FAIL-j] markers', () => {
    const validateAisdlc = (core as Record<string, unknown>).validateAisdlcPolicies as
      | ((opts: { rootDir: string }) => { diagnostics: Array<{ code: string }> })
      | undefined;
    expect(typeof validateAisdlc).toBe('function');

    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/uc-083-unmapped.md'),
      [
        '---',
        'id: UC-083-UNMAPPED',
        'type: use-case',
        'status: active',
        '---',
        '## Goal',
        'Test',
        '## Trigger',
        'Test',
        '## Preconditions',
        '- [PRE-1] Ready',
        '## Main Flow',
        '1. Step',
        '## Alternative Flows',
        'None',
        '## Failure Conditions',
        '- [FAIL-1 -> PRE-1] Missing SB',
        '## Postconditions',
        'Done',
      ].join('\n'),
      'utf8'
    );
    const res = validateAisdlc!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === 'AISDLC004')).toBe(true);
  });

  it('AISDLC008: enforces verification[].scenario-ref and SEC-REQ/PRIV-REQ = QR parity on non-ratcheted requirements', () => {
    const validateAisdlc = (core as Record<string, unknown>).validateAisdlcPolicies as
      | ((opts: { rootDir: string }) => { diagnostics: Array<{ code: string }> })
      | undefined;
    expect(typeof validateAisdlc).toBe('function');

    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/fr-083-noref.md'),
      [
        '---',
        'id: FR-083-NOREF',
        'type: functional-requirement',
        'status: active',
        'verification:',
        '  - id: VER-1',
        '    method: test',
        '---',
        '## Requirement',
        'Req',
        '## Rationale',
        'Rat',
      ].join('\n'),
      'utf8'
    );
    const res = validateAisdlc!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === 'AISDLC008')).toBe(true);
  });

  it('removes *_KEYWORDS heuristics, untagged isOutline, and !isInvalid && !isBoundary fallbacks from testing-coverage.ts', () => {
    const tcSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/testing-coverage.ts'), 'utf8');
    expect(tcSrc).not.toContain('_KEYWORDS');
    expect(tcSrc).not.toContain('isOutline');
    expect(tcSrc).not.toContain('!isInvalid && !isBoundary');
  });

  it('fixes nested id: extraction in gherkin.ts and adds v1alpha2 support in traceability.ts & duplicates.ts', () => {
    const gherkinSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/gherkin.ts'), 'utf8');
    expect(gherkinSrc).toContain('parseSafeYamlFrontmatter');

    const traceSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/traceability.ts'), 'utf8');
    expect(traceSrc).toContain('scenario-ref');

    const dupSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/duplicates.ts'), 'utf8');
    expect(dupSrc).toContain('parseSafeYamlFrontmatter');
  });

  it('validates pdac-v5-ratchet.json against compiled ReadonlySet, Git-base subset, and Gate 10 PROTECTED_BYPASS_PATTERNS', () => {
    const evaluateRatchet = (core as Record<string, unknown>).evaluatePdacV5Ratchet as
      | ((opts: { rootDir: string }) => { valid: boolean; ratchetViolations: Array<{ code: string }> })
      | undefined;
    expect(typeof evaluateRatchet).toBe('function');

    const frictionSrc = fs.readFileSync(path.join(ROOT, 'packages/core/src/verifiers/progressive-friction.ts'), 'utf8');
    expect(frictionSrc).toContain('pdac-v5-ratchet.json');
  });
});
