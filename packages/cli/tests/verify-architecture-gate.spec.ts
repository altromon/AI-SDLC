/**
 * RED Phase CLI Gate 15 Verification Suite for CHG-098 (@aisdlc/cli)
 * Cites: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001,
 *        SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY,
 *        PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION,
 *        ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS,
 *        TSK-098-03
 * Tag: @CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @automated @regression
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as verifyCmd from '../src/commands/verify.js';
import {
  buildArchitectureViolations,
  emitArchitectureJson,
  printArchitectureConsole,
} from '../src/commands/verify.js';
import * as checkCmd from '../src/commands/check.js';

type RunVerifyArchFn = (opts: { root: string; json?: boolean; silent?: boolean }) => boolean;
type AuditArchGateFn = (rootDir: string) => { name: string; status: string };

describe('CHG-098: CLI Dedicated Gate 15 (verify architecture, verify all, check)', () => {
  let tmpDir: string;

  function writeRel(relPath: string, content: string): void {
    const full = path.join(tmpDir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-cli-gate15-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  it('@nominal @invalid runVerifyArchitecture returns true (exitCode 0) on pass and false (exitCode 1) on fail in text & --json modes', () => {
    const runVerifyArchitecture = (verifyCmd as Record<string, unknown>).runVerifyArchitecture as
      | RunVerifyArchFn
      | undefined;
    expect(typeof runVerifyArchitecture, 'runVerifyArchitecture must be exported from packages/cli/src/commands/verify.ts').toBe(
      'function'
    );

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // Passing minimal non-executable architecture doc
    writeRel(
      'architecture/01_intro.md',
      [
        '---',
        'id: ARCH-INTRO-CLI',
        'type: architecture-introduction',
        'title: CLI Intro',
        'status: approved',
        'version: 1.0.0',
        'arc42-section: 1',
        'naf-perspective: Enterprise & Capability',
        'cites-product-actors: [ACT-HUMAN-ENGINEER]',
        'cites-quality-goals: [QR-001]',
        'cites-journeys: [JRN-001]',
        'verification:',
        '  - id: VER-CLI-1',
        '    kind: non-executable',
        '    rule: Vision reviewed',
        '    rationale: Non-runtime intro',
        '---',
        '# CLI Intro',
      ].join('\n')
    );

    expect(runVerifyArchitecture!({ root: tmpDir })).toBe(true);
    logSpy.mockClear();
    expect(runVerifyArchitecture!({ root: tmpDir, json: true })).toBe(true);
    const passJson = JSON.parse(String(logSpy.mock.calls.at(-1)?.[0])) as {
      gate: string;
      success: boolean;
      exitCode: number;
      violations: unknown[];
    };
    expect(passJson.gate).toBe('architecture');
    expect(passJson.success).toBe(true);
    expect(passJson.exitCode).toBe(0);
    expect(passJson.violations).toHaveLength(0);

    // Introduce failing legacy ADR (type: adr, missing verification[])
    writeRel(
      'specs/architecture/ADR-0001-BAD.md',
      '---\nid: ADR-0001-BAD\ntype: adr\ntitle: Legacy Bad\nstatus: accepted\nversion: 1.0.0\n---\n# Bad\n'
    );

    expect(runVerifyArchitecture!({ root: tmpDir })).toBe(false);
    logSpy.mockClear();
    expect(runVerifyArchitecture!({ root: tmpDir, json: true })).toBe(false);
    const failPayload = String(logSpy.mock.calls.at(-1)?.[0]);
    const failJson = JSON.parse(failPayload) as {
      gate: string;
      success: boolean;
      exitCode: number;
      violations: unknown[];
    };
    expect(failJson.gate).toBe('architecture');
    expect(failJson.success).toBe(false);
    expect(failJson.exitCode).toBe(1);
    expect(failJson.violations.length).toBeGreaterThan(0);
    expect(failPayload).not.toContain(tmpDir);
  });

  it('@nominal wires Gate 15 into runVerifyAll, runVerifyAllAsync, and aisdlc check (auditArchitectureGate)', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // 1. runVerifyAll JSON includes 'architecture' gate
    verifyCmd.runVerifyAll({ root: tmpDir, json: true });
    const allJson = JSON.parse(String(logSpy.mock.calls.at(-1)?.[0])) as {
      gates?: Array<{ gate?: string; name?: string }>;
      results?: Record<string, unknown>;
    };
    const allStr = JSON.stringify(allJson);
    expect(allStr).toContain('architecture');

    // 2. runVerifyAllAsync JSON includes 'architecture' gate
    logSpy.mockClear();
    await verifyCmd.runVerifyAllAsync({ root: tmpDir, json: true });
    const asyncStr = String(logSpy.mock.calls.at(-1)?.[0] ?? '');
    expect(asyncStr).toContain('architecture');

    // 3. aisdlc check exports auditArchitectureGate
    const auditArchitectureGate = (checkCmd as Record<string, unknown>).auditArchitectureGate as
      | AuditArchGateFn
      | undefined;
    expect(typeof auditArchitectureGate, 'auditArchitectureGate must be exported from packages/cli/src/commands/check.ts').toBe(
      'function'
    );
    const checkSummary = auditArchitectureGate!(tmpDir);
    expect(checkSummary.name.toLowerCase()).toContain('architecture');
  });

  it('exercises buildArchitectureViolations, emitArchitectureJson, and printArchitectureConsole directly', () => {
    const sampleRes = {
      success: false,
      evaluatedArtifacts: 1,
      compliantArtifacts: 0,
      failedArtifacts: 1,
      artifacts: [],
      violations: [
        {
          code: 'INVALID_VERIFICATION_CONTRACT' as const,
          artifactId: 'CMP-SAMPLE',
          artifactType: 'component',
          file: 'architecture/CMP-SAMPLE.md',
          ruleKind: 'verification' as const,
          message: 'Missing verification[]',
        },
      ],
    };
    const formatted = buildArchitectureViolations(sampleRes);
    expect(formatted).toHaveLength(1);
    expect(formatted[0].code).toBe('INVALID_VERIFICATION_CONTRACT');

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    emitArchitectureJson(sampleRes);
    const jsonPayload = JSON.parse(String(logSpy.mock.calls.at(-1)?.[0]));
    expect(jsonPayload.gate).toBe('architecture');
    expect(jsonPayload.exitCode).toBe(1);

    printArchitectureConsole(sampleRes, false);
    expect(logSpy.mock.calls.some((c) => String(c[0]).includes('Architecture Verification'))).toBe(true);
    logSpy.mockRestore();
  });
});
