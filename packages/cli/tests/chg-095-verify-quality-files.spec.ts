/**
 * Cites: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001, SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION, SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
 * Tag: @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001 @CHG-095-OUTPUT-TOKEN-OPTIMIZATION @automated @regression
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runVerifyQuality } from '../src/commands/verify.js';

const tempDirs: string[] = [];

function createCliTempWorkspace(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chg-095-cli-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'src', 'a.ts'),
    'export function a(): number {\n  return 1;\n}\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'b.ts'),
    'export function b(): number {\n  return 2;\n}\n',
    'utf-8'
  );
  fs.writeFileSync(path.join(dir, 'README.md'), '# Readme\n', 'utf-8');
  return dir;
}

afterEach(() => {
  vi.restoreAllMocks();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('CHG-095 CLI Contract: aisdlc verify quality --files', () => {
  it.each([
    { label: '@nominal single file', files: ['src/a.ts'], expectedTotal: 1 },
    { label: '@boundary two files (patch)', files: ['src/a.ts', 'src/b.ts'], expectedTotal: 2 },
  ])('$label succeeds with JSON summary.totalFiles = $expectedTotal', ({ files, expectedTotal }) => {
    const tmpDir = createCliTempWorkspace();
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const ok = runVerifyQuality({
      root: tmpDir,
      files,
      json: true,
    } as Parameters<typeof runVerifyQuality>[0]);

    expect(ok).toBe(true);
    const jsonCall = logSpy.mock.calls.find((c) => typeof c[0] === 'string' && c[0].startsWith('{'));
    expect(jsonCall).toBeDefined();
    const payload = JSON.parse(String(jsonCall![0])) as {
      success: boolean;
      summary: { totalFiles: number };
    };
    expect(payload.success).toBe(true);
    expect(payload.summary.totalFiles).toBe(expectedTotal);
  });

  it.each([
    {
      label: '@invalid empty files array',
      files: [] as string[],
      updateBaseline: false,
      enforceMode: undefined,
      code: 'TARGET_FILES_EMPTY',
    },
    {
      label: '@security traversal ../outside.ts',
      files: ['../outside.ts'],
      updateBaseline: false,
      enforceMode: undefined,
      code: 'PATH_OUTSIDE_WORKSPACE',
    },
    {
      label: '@invalid missing file',
      files: ['src/missing.ts'],
      updateBaseline: false,
      enforceMode: undefined,
      code: 'TARGET_FILE_NOT_FOUND',
    },
    {
      label: '@invalid unsupported extension README.md',
      files: ['README.md'],
      updateBaseline: false,
      enforceMode: undefined,
      code: 'TARGET_FILE_UNSUPPORTED',
    },
    {
      label: '@security --files + --update-baseline',
      files: ['src/a.ts'],
      updateBaseline: true,
      enforceMode: undefined,
      code: 'TARGETED_BASELINE_UPDATE_FORBIDDEN',
    },
    {
      label: '@invalid targetErrors overrides --mode PERMISSIVE',
      files: ['src/missing.ts'],
      updateBaseline: false,
      enforceMode: 'PERMISSIVE',
      code: 'TARGET_FILE_NOT_FOUND',
    },
  ])(
    '$label fails closed (returns false) with diagnostic $code',
    ({ files, updateBaseline, enforceMode, code }) => {
      const tmpDir = createCliTempWorkspace();
      const baselinePath = path.join(tmpDir, 'quality-baseline.json');
      const baselineContent = JSON.stringify({ version: '1.0.0', violations: [] });
      fs.writeFileSync(baselinePath, baselineContent, 'utf-8');

      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

      const ok = runVerifyQuality({
        root: tmpDir,
        files,
        updateBaseline,
        baseline: baselinePath,
        enforceMode,
        json: true,
      });

      expect(ok).toBe(false);
      expect(fs.readFileSync(baselinePath, 'utf-8')).toBe(baselineContent);

      const jsonCall = logSpy.mock.calls.find(
        (c) => typeof c[0] === 'string' && c[0].startsWith('{')
      );
      expect(jsonCall).toBeDefined();
      expect(String(jsonCall![0])).toContain(code);
    }
  );
});
