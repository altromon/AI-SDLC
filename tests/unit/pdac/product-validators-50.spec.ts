/**
 * Real per-code unit tests for PDaC v0.3 validators (TSK-083-04)
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { verifyPdacModel } from '../../../packages/core/src/index.js';

describe('PDaC v0.3 Real Per-Code Validators', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-pdac-real-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('emits PRODUCT003, PRODUCT004, PRODUCT005, PRODUCT006, PRODUCT009, PRODUCT101 on respective fixtures', () => {
    fs.writeFileSync(path.join(tmpDir, 'specs/product/unknown.md'), '---\nid: X-1\ntype: unknown-kind\nstatus: draft\n---\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-mismatch.md'), '---\nid: QR-1\ntype: functional-requirement\ntitle: Mismatch\nstatus: draft\nderived-from: [UC-MISSING]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nOnly one heading\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-dup1.md'), '---\nid: FR-DUP\ntype: functional-requirement\ntitle: Dup1\nstatus: draft\nderived-from: [UC-MISSING]\nverification: [{ id: V1, scenario: "a" }, { id: V1, scenario: "b" }]\n---\n## Requirement\nA\n## Rationale\nB\n', 'utf8');
    fs.writeFileSync(path.join(tmpDir, 'specs/product/fr-dup2.md'), '---\nid: FR-DUP\ntype: functional-requirement\ntitle: Dup2\nstatus: draft\nderived-from: [UC-MISSING]\nverification: [{ scenario: "a" }]\n---\n## Requirement\nA\n## Rationale\nB\n', 'utf8');

    const codes = new Set(verifyPdacModel({ rootDir: tmpDir }).diagnostics.map((d) => d.code));
    expect(codes.has('PRODUCT003')).toBe(true);
    expect(codes.has('PRODUCT004')).toBe(true);
    expect(codes.has('PRODUCT005')).toBe(true);
    expect(codes.has('PRODUCT006')).toBe(true);
    expect(codes.has('PRODUCT009')).toBe(true);
    expect(codes.has('PRODUCT101')).toBe(true);
  });

  it('emits PRODUCT010, PRODUCT011, PRODUCT012, PRODUCT013 on invalid domain-lifecycle', () => {
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/lc-bad.md'),
      [
        '---',
        'id: LC-BAD',
        'type: domain-lifecycle',
        'title: Bad LC',
        'status: active',
        'states:',
        '  - id: S1',
        '  - id: S1',
        '    terminal: true',
        'transitions:',
        '  - id: T1',
        '    from: S1',
        '    to: MISSING',
        '  - id: T1',
        '    from: S1',
        '    to: S1',
        '---',
        '## States',
        'S1',
        '## Transitions',
        'T1',
      ].join('\n'),
      'utf8'
    );
    const codes = new Set(verifyPdacModel({ rootDir: tmpDir }).diagnostics.map((d) => d.code));
    expect(codes.has('PRODUCT010')).toBe(true);
    expect(codes.has('PRODUCT011')).toBe(true);
    expect(codes.has('PRODUCT012')).toBe(true);
    expect(codes.has('PRODUCT013')).toBe(true);
  });

  it('emits PRODUCT064 and PRODUCT080 on SDD consumer without pdac-scope and malformed evidence', () => {
    fs.mkdirSync(path.join(tmpDir, 'specs/changes/CHG-1'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/changes/CHG-1/spec.md'), '---\nid: SPEC-1\n---\n# Spec\n', 'utf8');
    fs.mkdirSync(path.join(tmpDir, 'specs/product/evidence'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'specs/product/evidence/ev-1.json'), '{bad json', 'utf8');

    const codes = new Set(verifyPdacModel({ rootDir: tmpDir }).diagnostics.map((d) => d.code));
    expect(codes.has('PRODUCT064')).toBe(true);
    expect(codes.has('PRODUCT080')).toBe(true);
  });
});
