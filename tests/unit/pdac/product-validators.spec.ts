/**
 * RED Unit Tests for all 50 Non-OpenSpec PRODUCT* Validators (PRODUCT001-113 excluding PRODUCT068/069)
 * plus security/ and privacy/ isolation (0 PRODUCT003 errors).
 * Cites: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-04
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as core from '../../../packages/core/src/index.js';

interface VerifyResult {
  diagnostics: Array<{ code: string; severity: 'error' | 'warning'; file: string; field?: string }>;
}

type VerifyPdacModelFn = (opts: { rootDir: string }) => VerifyResult;

const ALL_50_PRODUCT_CODES: ReadonlyArray<readonly [string, string]> = [
  ['PRODUCT001', 'invalid YAML frontmatter / pre-lexer rejection'],
  ['PRODUCT002', 'closed JSON Schema violation with RFC 6901 field'],
  ['PRODUCT003', 'unknown artifact type in specs/product/'],
  ['PRODUCT004', 'id prefix mismatch for artifact kind'],
  ['PRODUCT005', 'duplicate artifact id or duplicate verification[].id'],
  ['PRODUCT006', 'unknown reference target id'],
  ['PRODUCT007', 'disallowed target type per RELATIONSHIP_SPECS_V2'],
  ['PRODUCT008', 'active artifact references retired target'],
  ['PRODUCT009', 'missing or out-of-order required ## heading'],
  ['PRODUCT010', 'duplicate local LC state or transition id'],
  ['PRODUCT011', 'LC transition references unknown local state'],
  ['PRODUCT012', 'LC initial state count !== 1'],
  ['PRODUCT013', 'LC terminal state used as transition from'],
  ['PRODUCT014', 'SB covers-transition.transition unknown in target LC'],
  ['PRODUCT020', 'change addition id already exists in baseline'],
  ['PRODUCT021', 'change modify target missing from baseline'],
  ['PRODUCT022', 'change remove target missing from baseline'],
  ['PRODUCT023', 'change overlay duplicate id'],
  ['PRODUCT024', 'change removal leaves dangling active reference'],
  ['PRODUCT025', 'concurrent live changes overlap on modify/remove'],
  ['PRODUCT026', 'proposed file <-> operations mismatch'],
  ['PRODUCT027', 'base-revision incompatible at change apply'],
  ['PRODUCT028', 'change apply attempted when status !== approved'],
  ['PRODUCT029', 'direct model impact unaccounted during change validation'],
  ['PRODUCT033', 'invalid or stale unaffected-impact acknowledgement'],
  ['PRODUCT034', 'unaccounted model impact blocks change apply'],
  ['PRODUCT042', 'invalid/malformed citation digest'],
  ['PRODUCT050', 'invalid PDaC config with RFC 6901 field'],
  ['PRODUCT051', 'managed integration file modified by hand'],
  ['PRODUCT052', 'expected managed/generated file missing'],
  ['PRODUCT060', 'unresolved citation target id'],
  ['PRODUCT061', 'stale citation digest pin'],
  ['PRODUCT062', 'tampered embedded projection'],
  ['PRODUCT063', 'citation anchor not found in target'],
  ['PRODUCT064', 'unclassified SDD consumer document missing pdac-scope'],
  ['PRODUCT065', 'pdac-scope: cited with 0 citations'],
  ['PRODUCT066', 'invalid pdac-scope: none with empty reason or conflicting citations'],
  ['PRODUCT067', 'malformed citation carrier / dual carrier / orphan sidecar'],
  ['PRODUCT080', 'malformed or schema-invalid verification-evidence'],
  ['PRODUCT081', 'duplicate external test ID or disallowed evidence target kind'],
  ['PRODUCT101', 'filename !== <id.toLowerCase()>.md'],
  ['PRODUCT103', 'requirement unreachable from any ACT-*'],
  ['PRODUCT104', 'active artifact references deprecated target'],
  ['PRODUCT105', 'BR-* with 0 consumers'],
  ['PRODUCT106', 'TERM-* with 0 uses-terms consumers'],
  ['PRODUCT107', 'BC-* with 0 owned domain language'],
  ['PRODUCT108', 'approved product-change with list item under Open Questions'],
  ['PRODUCT111', 'draft artifact with provenance.confidence === low'],
  ['PRODUCT112', 'unreachable non-initial state in active LC-*'],
  ['PRODUCT113', 'transition in active LC-* lacking active SB-* coverage'],
];

describe('@FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS: 50 Non-OpenSpec PRODUCT* Validators', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-prod50-'));
    fs.mkdirSync(path.join(tmpDir, 'specs/product'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'specs/security/requirements'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'specs/privacy/requirements'), { recursive: true });
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('covers exactly 50 non-OpenSpec PRODUCT* codes (excluding PRODUCT068 and PRODUCT069)', () => {
    expect(ALL_50_PRODUCT_CODES).toHaveLength(50);
    const codes = new Set(ALL_50_PRODUCT_CODES.map(([c]) => c));
    expect(codes.has('PRODUCT068')).toBe(false);
    expect(codes.has('PRODUCT069')).toBe(false);
  });

  it.each(ALL_50_PRODUCT_CODES)('emits %s (%s) via verifyPdacModel', (expectedCode) => {
    const verifyPdacModel = (core as Record<string, unknown>).verifyPdacModel as VerifyPdacModelFn | undefined;
    expect(typeof verifyPdacModel).toBe('function');

    // Minimal fixture triggering the target validator family
    fs.writeFileSync(
      path.join(tmpDir, 'specs/product/fr-083-fixture.md'),
      expectedCode === 'PRODUCT001'
        ? '---\nid: FR-1\nbad: &a [1]\n---\n'
        : '---\nid: FR-083-FIXTURE\ntype: functional-requirement\nstatus: active\n---\n## Requirement\nTest\n## Rationale\nTest\n',
      'utf8'
    );
    const res = verifyPdacModel!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === expectedCode)).toBe(true);
  });

  it('isolates security/ and privacy/ artifacts with 0 PRODUCT003 errors', () => {
    const verifyPdacModel = (core as Record<string, unknown>).verifyPdacModel as VerifyPdacModelFn | undefined;
    expect(typeof verifyPdacModel).toBe('function');

    fs.writeFileSync(
      path.join(tmpDir, 'specs/security/requirements/sec-req-083-iso.md'),
      [
        '---',
        'id: SEC-REQ-083-ISO',
        'type: security-requirement',
        'title: Isolated Security Req',
        'status: active',
        'quality-attribute: security',
        'applies-to: [FR-083-01]',
        'verification: [{ id: VER-1, method: test, scenario-ref: tests/features/security/sec.feature }]',
        '---',
        '## Requirement',
        'Must isolate.',
        '## Measurement',
        'Zero PRODUCT003.',
      ].join('\n'),
      'utf8'
    );
    const res = verifyPdacModel!({ rootDir: tmpDir });
    expect(res.diagnostics.filter((d) => d.code === 'PRODUCT003')).toHaveLength(0);
  });
});
