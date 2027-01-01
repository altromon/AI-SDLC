/**
 * RED Phase CLI Gate 16 Verification Suite for CHG-099 (@aisdlc/cli)
 * Cites: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001,
 *        SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE,
 *        PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION,
 *        TSK-099-02
 * Tag: @CHG-099-AST-ANTI-VACUOUS-TEST-GATE @automated @regression
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as verifyCmd from '../src/commands/verify.js';
import * as checkCmd from '../src/commands/check.js';

type RunVerifyTestQualityFn = (opts: { root: string; json?: boolean; silent?: boolean }) => boolean;
type AuditTestQualityGateFn = (rootDir: string) => { name: string; status: string };

describe('CHG-099: CLI Dedicated Gate 16 (verify test-quality, verify all, check)', () => {
  let tmpDir: string;

  function writeRel(relPath: string, content: string): void {
    const full = path.join(tmpDir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf-8');
  }

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-cli-gate16-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });

  it('@nominal @invalid @privacy runVerifyTestQuality returns true (exitCode 0) on pass and false (exitCode 1) on fail in text & --json modes with zero host path or source echo', () => {
    const runVerifyTestQuality = (verifyCmd as Record<string, unknown>).runVerifyTestQuality as
      | RunVerifyTestQualityFn
      | undefined;
    expect(
      typeof runVerifyTestQuality,
      'runVerifyTestQuality must be exported from packages/cli/src/commands/verify.ts'
    ).toBe('function');

    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // 1. Passing meaningful test
    writeRel('src/calc.ts', 'export const double = (n: number): number => n * 2;\n');
    writeRel(
      'tests/calc.spec.ts',
      [
        "import { expect, it } from 'vitest';",
        "import { double } from '../src/calc.js';",
        "it('doubles 3 to 6', () => {",
        '  expect(double(3)).toBe(6);',
        '});',
      ].join('\n')
    );

    expect(runVerifyTestQuality!({ root: tmpDir })).toBe(true);
    logSpy.mockClear();
    expect(runVerifyTestQuality!({ root: tmpDir, json: true })).toBe(true);
    const passJson = JSON.parse(String(logSpy.mock.calls.at(-1)?.[0])) as {
      gate: string;
      success: boolean;
      exitCode: number;
      violations: unknown[];
    };
    expect(passJson.gate).toBe('test-quality');
    expect(passJson.success).toBe(true);
    expect(passJson.exitCode).toBe(0);
    expect(passJson.violations).toHaveLength(0);

    // 2. Failing vacuous test with embedded secret
    writeRel(
      'tests/bad.spec.ts',
      [
        "import { expect, it } from 'vitest';",
        "it('vacuous secret case', () => {",
        '  const secret = "CLI_SECRET_DO_NOT_ECHO_099";',
        '  expect(secret).toBe(secret);',
        '});',
      ].join('\n')
    );

    expect(runVerifyTestQuality!({ root: tmpDir })).toBe(false);
    logSpy.mockClear();
    expect(runVerifyTestQuality!({ root: tmpDir, json: true })).toBe(false);
    const failPayload = String(logSpy.mock.calls.at(-1)?.[0]);
    const failJson = JSON.parse(failPayload) as {
      gate: string;
      success: boolean;
      exitCode: number;
      violations: Array<{ code: string; file: string }>;
    };
    expect(failJson.gate).toBe('test-quality');
    expect(failJson.success).toBe(false);
    expect(failJson.exitCode).toBe(1);
    expect(failJson.violations.length).toBeGreaterThan(0);
    expect(failPayload).not.toContain(tmpDir);
    expect(failPayload).not.toContain(tmpDir.replace(/\\/g, '/'));
    expect(failPayload).not.toContain('CLI_SECRET_DO_NOT_ECHO_099');
  });

  it('@nominal wires Gate 16 into runVerifyAll, runVerifyAllAsync, and aisdlc check (auditTestQualityGate)', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // 1. runVerifyAll JSON includes 'test-quality' / 'testQuality'
    verifyCmd.runVerifyAll({ root: tmpDir, json: true });
    const allStr = String(logSpy.mock.calls.at(-1)?.[0] ?? '');
    expect(allStr).toMatch(/test-quality|testQuality/);

    // 2. runVerifyAllAsync JSON includes 'test-quality' / 'testQuality'
    logSpy.mockClear();
    await verifyCmd.runVerifyAllAsync({ root: tmpDir, json: true });
    const asyncStr = String(logSpy.mock.calls.at(-1)?.[0] ?? '');
    expect(asyncStr).toMatch(/test-quality|testQuality/);

    // 3. aisdlc check exports auditTestQualityGate
    const checkSummary = checkCmd.auditTestQualityGate(tmpDir);
    expect(checkSummary.name.toLowerCase()).toContain('test quality');
  });

  it('@nominal directly exercises buildTestQualityViolations, emitTestQualityJson, and printTestQualityConsole', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const sampleResult = {
      success: false,
      filesScanned: 1,
      testsAnalyzed: 2,
      violationsCount: 1,
      violations: [
        {
          code: 'TAUTOLOGICAL_ASSERTION' as const,
          file: 'tests/sample.spec.ts',
          line: 4,
          testName: 'always true',
          language: 'typescript' as const,
          message: 'Assertion always passes.',
        },
      ],
    };

    const mapped = verifyCmd.buildTestQualityViolations(sampleResult);
    expect(mapped).toHaveLength(1);
    expect(mapped[0]?.code).toBe('TAUTOLOGICAL_ASSERTION');

    verifyCmd.emitTestQualityJson(sampleResult);
    const jsonOut = JSON.parse(String(logSpy.mock.calls.at(-1)?.[0])) as { gate: string; exitCode: number };
    expect(jsonOut.gate).toBe('test-quality');
    expect(jsonOut.exitCode).toBe(1);

    logSpy.mockClear();
    verifyCmd.printTestQualityConsole(sampleResult);
    const consoleOut = logSpy.mock.calls.map((c) => String(c[0])).join('\n');
    expect(consoleOut).toContain('TAUTOLOGICAL_ASSERTION');
    expect(consoleOut).toContain('tests/sample.spec.ts:4');
  });
});
