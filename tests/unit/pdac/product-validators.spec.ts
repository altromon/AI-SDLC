/**
 * Unit Tests for all 50 Non-OpenSpec PRODUCT* Validators (PRODUCT001-113 excluding PRODUCT068/069)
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

function writeFile(root: string, rel: string, content: string): void {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

const VALID_LC = (extra = '', status = 'active'): string => [
  '---',
  'id: LC-1',
  'type: domain-lifecycle',
  'title: Order Lifecycle',
  `status: ${status}`,
  'states:',
  '  - id: INIT',
  '    initial: true',
  '  - id: PENDING',
  '  - id: DONE',
  '    terminal: true',
  'transitions:',
  '  - id: T1',
  '    from: INIT',
  '    to: PENDING',
  '  - id: T2',
  '    from: PENDING',
  '    to: DONE',
  extra,
  '---',
  '## Purpose',
  'P',
  '## Invariants',
  'I',
  '## State Semantics',
  '[DONE -> NOMINAL]',
  '## Transition Semantics',
  'T1, T2',
  '## Boundaries',
  'B',
].filter(Boolean).join('\n');

const FIXTURE_BUILDERS: Record<string, (root: string) => void> = {
  PRODUCT001: (r) => writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\nbad: &a [1]\n---\n'),
  PRODUCT002: (r) => writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\nstatus: active\n---\n## Requirement\nR\n## Rationale\nR\n'),
  PRODUCT003: (r) => writeFile(r, 'specs/product/x-1.md', '---\nid: X-1\ntype: invalid-kind\nstatus: draft\n---\n'),
  PRODUCT004: (r) => writeFile(r, 'specs/product/qr-1.md', '---\nid: QR-1\ntype: functional-requirement\ntitle: Mismatch\nstatus: draft\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n'),
  PRODUCT005: (r) => {
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F1\nstatus: draft\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n');
    writeFile(r, 'specs/product/fr-1-dup.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F2\nstatus: draft\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n');
  },
  PRODUCT006: (r) => writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F1\nstatus: draft\nderived-from: [UC-MISSING]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n'),
  PRODUCT007: (r) => {
    writeFile(r, 'specs/product/act-1.md', '---\nid: ACT-1\ntype: actor\ntitle: Actor\nstatus: active\n---\n## Role\nR\n## Responsibilities\nR\n');
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F1\nstatus: draft\nuses-terms: [ACT-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n');
  },
  PRODUCT008: (r) => {
    writeFile(r, 'specs/product/uc-1.md', '---\nid: UC-1\ntype: use-case\ntitle: Retired UC\nstatus: retired\n---\n## Summary\nS\n## Main Flow\nM\n');
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F1\nstatus: active\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n');
  },
  PRODUCT009: (r) => writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F1\nstatus: draft\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nOnly one heading\n'),
  PRODUCT010: (r) => writeFile(r, 'specs/product/lc-1.md', '---\nid: LC-1\ntype: domain-lifecycle\ntitle: LC\nstatus: draft\nstates:\n  - id: S1\n    initial: true\n  - id: S1\n    terminal: true\ntransitions: []\n---\n## States\nS\n## Transitions\nT\n'),
  PRODUCT011: (r) => writeFile(r, 'specs/product/lc-1.md', '---\nid: LC-1\ntype: domain-lifecycle\ntitle: LC\nstatus: draft\nstates:\n  - id: S1\n    initial: true\ntransitions:\n  - id: T1\n    from: S1\n    to: GHOST\n---\n## States\nS\n## Transitions\nT\n'),
  PRODUCT012: (r) => writeFile(r, 'specs/product/lc-1.md', '---\nid: LC-1\ntype: domain-lifecycle\ntitle: LC\nstatus: draft\nstates:\n  - id: S1\ntransitions: []\n---\n## States\nS\n## Transitions\nT\n'),
  PRODUCT013: (r) => writeFile(r, 'specs/product/lc-1.md', '---\nid: LC-1\ntype: domain-lifecycle\ntitle: LC\nstatus: draft\nstates:\n  - id: S1\n    initial: true\n  - id: END\n    terminal: true\ntransitions:\n  - id: T1\n    from: END\n    to: S1\n---\n## States\nS\n## Transitions\nT\n'),
  PRODUCT014: (r) => {
    writeFile(r, 'specs/product/lc-1.md', VALID_LC('', 'active'));
    writeFile(r, 'specs/product/sb-1.md', '---\nid: SB-1\ntype: structured-behaviour\ntitle: SB\nstatus: active\ncovers-transition:\n  lifecycle: LC-1\n  transition: T-UNKNOWN\n---\n## Intent\n[COVERS: NOMINAL]\n## Boundaries\nB\n');
  },
  PRODUCT020: (r) => {
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F1\nstatus: active\n---\n## Requirement\nR\n## Rationale\nR\n');
    writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: add\n    id: FR-1\n---\n## Summary\nS\n## Impact\nI\n');
  },
  PRODUCT021: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: modify\n    id: FR-MISSING\n---\n## Summary\nS\n## Impact\nI\n'),
  PRODUCT022: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: remove\n    id: FR-MISSING\n---\n## Summary\nS\n## Impact\nI\n'),
  PRODUCT023: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: add\n    id: FR-NEW\n  - op: add\n    id: FR-NEW\n---\n## Summary\nS\n## Impact\nI\n'),
  PRODUCT024: (r) => {
    writeFile(r, 'specs/product/uc-1.md', '---\nid: UC-1\ntype: use-case\ntitle: U\nstatus: active\n---\n## Summary\nS\n## Main Flow\nM\n');
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: active\nderived-from: [UC-1]\n---\n## Requirement\nR\n## Rationale\nR\n');
    writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: remove\n    id: UC-1\n---\n## Summary\nS\n## Impact\nI\n');
  },
  PRODUCT025: (r) => {
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: active\n---\n## Requirement\nR\n## Rationale\nR\n');
    writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: modify\n    id: FR-1\n---\n');
    writeFile(r, 'specs/product/changes/chg-2/change.md', '---\nid: CHG-2\ntype: product-change\nstatus: draft\noperations:\n  - op: modify\n    id: FR-1\n---\n');
  },
  PRODUCT026: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\noperations:\n  - op: add\n    id: FR-1\n    file: missing-proposed.md\n---\n'),
  PRODUCT027: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: approved\nbase-revision-compatible: false\n---\n'),
  PRODUCT028: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\napply-requested: true\n---\n'),
  PRODUCT029: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\nunaccounted-impacts: [FR-1]\n---\n'),
  PRODUCT033: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: draft\nunaffected-impact-stale: true\n---\n'),
  PRODUCT034: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: approved\napply-requested: true\nunaccounted-impacts: [FR-1]\n---\n'),
  PRODUCT042: (r) => writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\npdac-scope: cited\ncitations:\n  - id: FR-1\n    digest: bad-digest\n---\n'),
  PRODUCT050: (r) => writeFile(r, 'specs/product/config.yaml', 'unknown-config-key: true\n'),
  PRODUCT051: (r) => {
    writeFile(r, 'specs/product/managed.md', 'modified by hand\n');
    writeFile(r, 'specs/product/config.yaml', 'managed-files:\n  - path: specs/product/managed.md\n    digest: sha256:0000000000000000000000000000000000000000000000000000000000000000\n');
  },
  PRODUCT052: (r) => writeFile(r, 'specs/product/config.yaml', 'managed-files:\n  - path: specs/product/missing-managed.md\n'),
  PRODUCT060: (r) => writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\npdac-scope: cited\ncitations:\n  - id: FR-UNKNOWN\n    digest: sha256:0000000000000000000000000000000000000000000000000000000000000000\n---\n'),
  PRODUCT061: (r) => {
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: active\n---\n## Requirement\nR\n## Rationale\nR\n');
    writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\npdac-scope: cited\ncitations:\n  - id: FR-1\n    digest: sha256:0000000000000000000000000000000000000000000000000000000000000000\n---\n');
  },
  PRODUCT062: (r) => writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\npdac-scope: none\npdac-scope-reason: ok\n---\n<!-- pdac:projection:tampered -->\n'),
  PRODUCT063: (r) => {
    const target = '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: active\n---\n## Requirement\nR\n## Rationale\nR\n';
    writeFile(r, 'specs/product/fr-1.md', target);
    const digest = core.contentDigestBytes(Buffer.from(target, 'latin1'));
    writeFile(r, 'specs/changes/chg-1/spec.md', `---\nid: SPEC-1\npdac-scope: cited\ncitations:\n  - id: FR-1\n    digest: ${digest}\n    anchor: MISSING-ANCHOR\n---\n`);
  },
  PRODUCT064: (r) => writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\n---\n# Spec\n'),
  PRODUCT065: (r) => writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\npdac-scope: cited\n---\n'),
  PRODUCT066: (r) => writeFile(r, 'specs/changes/chg-1/spec.md', '---\nid: SPEC-1\npdac-scope: none\n---\n'),
  PRODUCT067: (r) => writeFile(r, 'specs/changes/chg-1/orphan.citations.yaml', 'citations: []\n'),
  PRODUCT080: (r) => writeFile(r, 'specs/product/evidence/ev-1.json', '{invalid json'),
  PRODUCT081: (r) => {
    writeFile(r, 'specs/product/act-1.md', '---\nid: ACT-1\ntype: actor\ntitle: A\nstatus: active\n---\n## Role\nR\n## Responsibilities\nR\n');
    writeFile(r, 'specs/product/evidence/ev-1.json', '{"external-test-id":"T-1","target":"ACT-1"}');
    writeFile(r, 'specs/product/evidence/ev-2.json', '{"external-test-id":"T-1","target":"ACT-1"}');
  },
  PRODUCT101: (r) => writeFile(r, 'specs/product/wrong-name.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: draft\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n'),
  PRODUCT103: (r) => writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: draft\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n'),
  PRODUCT104: (r) => {
    writeFile(r, 'specs/product/uc-1.md', '---\nid: UC-1\ntype: use-case\ntitle: Dep UC\nstatus: deprecated\n---\n## Summary\nS\n## Main Flow\nM\n');
    writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: active\nderived-from: [UC-1]\nverification: [{ scenario: "s" }]\n---\n## Requirement\nR\n## Rationale\nR\n');
  },
  PRODUCT105: (r) => writeFile(r, 'specs/product/br-1.md', '---\nid: BR-1\ntype: business-rule\ntitle: Rule\nstatus: active\n---\n## Rule\nR\n## Rationale\nR\n'),
  PRODUCT106: (r) => writeFile(r, 'specs/product/term-1.md', '---\nid: TERM-1\ntype: domain-term\ntitle: Term\nstatus: active\n---\n## Definition\nD\n## Context\nC\n'),
  PRODUCT107: (r) => writeFile(r, 'specs/product/bc-1.md', '---\nid: BC-1\ntype: bounded-context\ntitle: BC\nstatus: active\n---\n## Purpose\nP\n## Boundaries\nB\n'),
  PRODUCT108: (r) => writeFile(r, 'specs/product/changes/chg-1/change.md', '---\nid: CHG-1\ntype: product-change\nstatus: approved\n---\n## Open Questions\n- Unresolved item?\n'),
  PRODUCT111: (r) => writeFile(r, 'specs/product/fr-1.md', '---\nid: FR-1\ntype: functional-requirement\ntitle: F\nstatus: draft\nprovenance:\n  source: code\n  confidence: low\n---\n## Requirement\nR\n## Rationale\nR\n'),
  PRODUCT112: (r) => writeFile(r, 'specs/product/lc-1.md', '---\nid: LC-1\ntype: domain-lifecycle\ntitle: LC\nstatus: active\nstates:\n  - id: INIT\n    initial: true\n  - id: ISLAND\n  - id: DONE\n    terminal: true\ntransitions:\n  - id: T1\n    from: INIT\n    to: DONE\n---\n## States\nS\n## Transitions\nT\n'),
  PRODUCT113: (r) => writeFile(r, 'specs/product/lc-1.md', VALID_LC('', 'active')),
};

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

    const setup = FIXTURE_BUILDERS[expectedCode];
    expect(typeof setup).toBe('function');
    setup(tmpDir);

    const res = verifyPdacModel!({ rootDir: tmpDir });
    expect(res.diagnostics.some((d) => d.code === expectedCode)).toBe(true);
  });

  it('isolates security/ and privacy/ artifacts with 0 PRODUCT003 errors', () => {
    const verifyPdacModel = (core as Record<string, unknown>).verifyPdacModel as VerifyPdacModelFn | undefined;
    expect(typeof verifyPdacModel).toBe('function');

    writeFile(
      tmpDir,
      'specs/security/requirements/sec-req-083-iso.md',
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
      ].join('\n')
    );
    const res = verifyPdacModel!({ rootDir: tmpDir });
    expect(res.diagnostics.filter((d) => d.code === 'PRODUCT003')).toHaveLength(0);
  });
});
