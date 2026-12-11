/**
 * AI-SDLC: CHG-084 RED Test Suite — Verification Evidence Emission & AISDLC006/PRODUCT080-081 Gate
 * Cites: TSK-084-03, TSK-084-04, FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE, SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD, PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
 * Tag: @FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE @SEC-REQ-084-02 @PRIV-REQ-084-01 @CHG-084
 */

import { execFileSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contentDigestFile } from '../../packages/core/src/pdac/digest.js';
import { createPdacSchemaRegistry } from '../../packages/core/src/pdac/schema-registry.js';
import * as validatorsEvidence from '../../packages/core/src/pdac/validators-citations-evidence.js';
import * as bddRunner from '../../packages/core/src/verifiers/bdd-runner.js';
import { verifyTestingCoverage } from '../../packages/core/src/verifiers/testing-coverage.js';

interface EvidenceContract {
  buildVerificationEvidence: (options: {
    rootDir: string;
    provider?: string;
    runId?: string;
    results: Array<{
      'test-id': string;
      level: 'domain' | 'component' | 'integration' | 'end-to-end' | 'manual' | 'exploratory';
      outcome: 'passed' | 'failed' | 'inconclusive';
      citations: Array<{ id: string; digest: string }>;
    }>;
  }) => {
    format: 'pdac-verification-evidence/v1alpha1';
    provider: string;
    'run-id': string;
    revision: string;
    results: Array<{
      'test-id': string;
      level: string;
      outcome: string;
      citations: Array<{ id: string; digest: string }>;
    }>;
  };
  writeVerificationEvidence: (
    doc: ReturnType<EvidenceContract['buildVerificationEvidence']>,
    outputPath: string,
    options?: { rootDir?: string }
  ) => string;
  appendVerificationEvidenceResults: (options: {
    rootDir: string;
    outputPath?: string;
    provider?: string;
    runId?: string;
    results: Array<{
      'test-id': string;
      level: 'domain' | 'component' | 'integration' | 'end-to-end' | 'manual' | 'exploratory';
      outcome: 'passed' | 'failed' | 'inconclusive';
      citations: Array<{ id: string; digest: string }>;
    }>;
  }) => string;
}

function getEvidenceContract(): EvidenceContract {
  const mod = bddRunner as unknown as Partial<EvidenceContract>;
  expect(mod.buildVerificationEvidence, 'buildVerificationEvidence must be exported from bdd-runner.ts').toBeTypeOf('function');
  expect(mod.writeVerificationEvidence, 'writeVerificationEvidence must be exported from bdd-runner.ts').toBeTypeOf('function');
  expect(mod.appendVerificationEvidenceResults, 'appendVerificationEvidenceResults must be exported from bdd-runner.ts').toBeTypeOf('function');
  return mod as EvidenceContract;
}

type VerifyEvidenceFileFn = (
  rootDir: string,
  evidencePath?: string
) => Array<{ code: string; severity: string; file: string; message: string; field?: string }>;

function getVerifyEvidenceFileFn(): VerifyEvidenceFileFn {
  const fn = (validatorsEvidence as unknown as { verifyVerificationEvidenceFile?: VerifyEvidenceFileFn })
    .verifyVerificationEvidenceFile;
  expect(fn, 'verifyVerificationEvidenceFile must be exported from validators-citations-evidence.ts').toBeTypeOf('function');
  return fn!;
}

function writeSbSpec(rootDir: string, id: string): string {
  const dir = path.join(rootDir, 'specs', 'product', 'behaviours');
  fs.mkdirSync(dir, { recursive: true });
  const filePath = path.join(dir, `${id}.md`);
  fs.writeFileSync(
    filePath,
    [
      '---',
      `id: ${id}`,
      'type: structured-behaviour',
      `title: ${id}`,
      'status: active',
      'when: action runs',
      'then:',
      '  - expected outcome holds',
      '---',
      '',
    ].join('\n'),
    'utf-8'
  );
  return filePath;
}

describe('@FR-084-03 @TSK-084-03 @TSK-084-04: Verification Evidence Emission & AISDLC006/PRODUCT080-081 Gate', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg084-evidence-'));
  });

  afterEach(() => {
    if (fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('serializes evidence lock access and merges results without losing prior test IDs', () => {
    const lockPath = path.join(tmpDir, 'verification-evidence.json.lock');
    const lockFd = bddRunner.acquireVerificationEvidenceLock(lockPath);
    expect(fs.existsSync(lockPath)).toBe(true);
    bddRunner.releaseVerificationEvidenceLock(lockFd, lockPath);
    expect(fs.existsSync(lockPath)).toBe(false);

    const merged = bddRunner.mergeVerificationEvidenceResults(
      {
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'vitest-bdd',
        'run-id': 'run',
        revision: '0'.repeat(40),
        results: [
          {
            'test-id': 'test-a',
            level: 'integration',
            outcome: 'passed',
            citations: [],
          },
        ],
      },
      [
        {
          'test-id': 'test-b',
          level: 'integration',
          outcome: 'passed',
          citations: [],
        },
      ]
    );
    expect(merged.map((entry) => entry['test-id']).sort()).toEqual(['test-a', 'test-b']);
  });

  it('builds and atomically writes pdac-verification-evidence/v1alpha1 conforming to verification-evidence.schema.json with zero PII', () => {
    const contract = getEvidenceContract();
    const sbPath = writeSbSpec(tmpDir, 'SB-084-01-TEST');
    const digest = contentDigestFile(sbPath);

    const doc = contract.buildVerificationEvidence({
      rootDir: tmpDir,
      provider: 'vitest-bdd',
      runId: 'run-084-01',
      results: [
        {
          'test-id': 'test-z',
          level: 'integration',
          outcome: 'passed',
          citations: [{ id: 'SB-084-01-TEST', digest }],
        },
        {
          'test-id': 'test-a',
          level: 'domain',
          outcome: 'passed',
          citations: [{ id: 'SB-084-01-TEST', digest }],
        },
      ],
    });

    expect(doc.format).toBe('pdac-verification-evidence/v1alpha1');
    expect(doc.revision).toMatch(/^[0-9a-f]{40}$/);
    expect(doc.results.map((r) => r['test-id'])).toEqual(['test-a', 'test-z']);

    const outPath = path.join(tmpDir, 'reports', 'verification-evidence.json');
    contract.writeVerificationEvidence(doc, outPath, { rootDir: tmpDir });
    expect(fs.existsSync(outPath)).toBe(true);

    const raw = fs.readFileSync(outPath, 'utf-8');
    expect(raw).not.toContain(os.homedir().replace(/\\/g, '/'));
    expect(raw).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);

    const registry = createPdacSchemaRegistry(path.resolve(__dirname, '../..'));
    const validation = registry.validate('verification-evidence', JSON.parse(raw));
    expect(validation.errors).toEqual([]);
  });

  it('rejects symlink and traversal targets in writeVerificationEvidence', () => {
    const contract = getEvidenceContract();
    const sbPath = writeSbSpec(tmpDir, 'SB-084-02-SYM');
    const doc = contract.buildVerificationEvidence({
      rootDir: tmpDir,
      results: [
        {
          'test-id': 't1',
          level: 'domain',
          outcome: 'passed',
          citations: [{ id: 'SB-084-02-SYM', digest: contentDigestFile(sbPath) }],
        },
      ],
    });

    expect(() =>
      contract.writeVerificationEvidence(doc, path.join(tmpDir, '..', 'outside.json'), {
        rootDir: tmpDir,
      })
    ).toThrow(/ERR_PATH_TRAVERSAL_DETECTED/);
  });

  it('flags missing evidence (AISDLC006), malformed JSON/schema without scalar echo (PRODUCT080), and duplicate test-id or disallowed target kind (PRODUCT081)', () => {
    const verifyEvidence = getVerifyEvidenceFileFn();
    const sbPath = writeSbSpec(tmpDir, 'SB-084-03-GATE');
    const digest = contentDigestFile(sbPath);

    // 1. Missing file -> AISDLC006
    const missingDiags = verifyEvidence(tmpDir);
    expect(missingDiags.some((d) => d.code === 'AISDLC006')).toBe(true);

    // 2. Schema invalid with sensitive scalar value -> PRODUCT080 with RFC 6901 pointer and NO scalar echo
    const reportsDir = path.join(tmpDir, 'reports');
    fs.mkdirSync(reportsDir, { recursive: true });
    const evidencePath = path.join(reportsDir, 'verification-evidence.json');
    const secretSentinel = 'SECRET_SCALAR_VALUE_DO_NOT_ECHO';
    fs.writeFileSync(
      evidencePath,
      JSON.stringify({
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'vitest',
        'run-id': 'r1',
        revision: '0'.repeat(40),
        results: [
          {
            'test-id': 't1',
            level: secretSentinel,
            outcome: 'passed',
            citations: [{ id: 'SB-084-03-GATE', digest }],
          },
        ],
      }),
      'utf-8'
    );
    const schemaDiags = verifyEvidence(tmpDir, evidencePath);
    expect(schemaDiags.some((d) => d.code === 'PRODUCT080')).toBe(true);
    expect(schemaDiags.some((d) => (d.field ?? '').startsWith('/'))).toBe(true);
    expect(JSON.stringify(schemaDiags)).not.toContain(secretSentinel);

    // 3. Duplicate test-id and disallowed target kind (actor) -> PRODUCT081
    const actorDir = path.join(tmpDir, 'specs', 'product', 'actors');
    fs.mkdirSync(actorDir, { recursive: true });
    const actorPath = path.join(actorDir, 'ACT-084-TEMP.md');
    fs.writeFileSync(
      actorPath,
      '---\nid: ACT-084-TEMP\ntype: actor\ntitle: Temp Actor\nstatus: active\n---\n',
      'utf-8'
    );
    const actorDigest = contentDigestFile(actorPath);

    fs.writeFileSync(
      evidencePath,
      JSON.stringify({
        format: 'pdac-verification-evidence/v1alpha1',
        provider: 'vitest',
        'run-id': 'r2',
        revision: '0'.repeat(40),
        results: [
          {
            'test-id': 'dup-id',
            level: 'domain',
            outcome: 'passed',
            citations: [{ id: 'SB-084-03-GATE', digest }],
          },
          {
            'test-id': 'dup-id',
            level: 'domain',
            outcome: 'passed',
            citations: [{ id: 'ACT-084-TEMP', digest: actorDigest }],
          },
        ],
      }),
      'utf-8'
    );
    const dupDiags = verifyEvidence(tmpDir, evidencePath);
    expect(dupDiags.filter((d) => d.code === 'PRODUCT081').length).toBeGreaterThanOrEqual(2);
  });

  it('blocks stale digest, non-passed outcome, missing active SB-* coverage, and stale git revision with AISDLC006', () => {
    const verifyEvidence = getVerifyEvidenceFileFn();
    const contract = getEvidenceContract();

    const sb1 = writeSbSpec(tmpDir, 'SB-084-04-A');
    writeSbSpec(tmpDir, 'SB-084-04-B');

    // Initialize git repo to test revision !== HEAD
    execFileSync('git', ['init'], { cwd: tmpDir, stdio: 'ignore' });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpDir, stdio: 'ignore' });
    execFileSync('git', ['config', 'user.name', 'Test'], { cwd: tmpDir, stdio: 'ignore' });
    execFileSync('git', ['add', '.'], { cwd: tmpDir, stdio: 'ignore' });
    execFileSync('git', ['commit', '-m', 'init'], { cwd: tmpDir, stdio: 'ignore' });

    const evidencePath = path.join(tmpDir, 'reports', 'verification-evidence.json');
    const doc = contract.buildVerificationEvidence({
      rootDir: tmpDir,
      results: [
        {
          'test-id': 't-only-a',
          level: 'domain',
          outcome: 'failed',
          citations: [{ id: 'SB-084-04-A', digest: 'sha256:' + 'f'.repeat(64) }],
        },
      ],
    });
    doc.revision = 'a'.repeat(40); // mismatch HEAD
    contract.writeVerificationEvidence(doc, evidencePath, { rootDir: tmpDir });

    const diags = verifyEvidence(tmpDir, evidencePath);
    const a006 = diags.filter((d) => d.code === 'AISDLC006');
    // Should report revision mismatch, failed outcome, stale digest, and missing SB-084-04-B coverage
    expect(a006.length).toBeGreaterThanOrEqual(4);

    // Also verify verifyTestingCoverage blocks when enforceVerificationEvidence is enabled
    const cov = verifyTestingCoverage({
      rootDir: tmpDir,
      enforceVerificationEvidence: true,
    } as Parameters<typeof verifyTestingCoverage>[0]);
    expect(cov.success).toBe(false);
    expect(sb1).toBeTruthy();
  });

  it('checkLegacyEvidenceTargetAndTestId flags duplicate legacy external-test-id and disallowed target', () => {
    const byId = new Map([
      [
        'ACT-1',
        {
          id: 'ACT-1',
          type: 'actor',
          status: 'active',
          relFile: 'specs/product/act-1.md',
          file: path.join(tmpDir, 'specs/product/act-1.md'),
          digest: '0'.repeat(64),
          data: {},
        },
      ],
    ]) as unknown as Parameters<typeof validatorsEvidence.checkLegacyEvidenceTargetAndTestId>[2];
    const seen = new Set<string>(['T-1']);
    const diags = validatorsEvidence.checkLegacyEvidenceTargetAndTestId(
      'specs/product/evidence/ev-1.json',
      { 'external-test-id': 'T-1', target: 'ACT-1' },
      byId,
      seen
    );
    expect(diags.filter((d) => d.code === 'PRODUCT081')).toHaveLength(2);
  });
});
