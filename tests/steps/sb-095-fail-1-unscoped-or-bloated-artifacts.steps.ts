/**
 * Cites: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001, SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
 * Tag: @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001 @SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  verifyQualityGate,
  type QualityGateResult,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let targetFiles: string[] = [];
  let result: (QualityGateResult & { targetErrors?: string[] }) | undefined;

  registry.given(
    'an aisdlc verify quality --files invocation referencing a path outside the workspace root, a non-existent file, or a source file violating AST quality thresholds',
    () => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb095-fail1-'));
      fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'src', 'valid.ts'),
        'export function ok(): number { return 1; }\n',
        'utf-8'
      );
      targetFiles = ['../outside-workspace.ts', 'src/missing.ts'];
    }
  );

  registry.when(
    'aisdlc verify quality --files validates target confinement and evaluates quality metrics',
    () => {
      try {
        result = verifyQualityGate({
          rootDir: tmpDir,
          files: targetFiles,
        } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
          targetErrors?: string[];
        };
      } finally {
        if (tmpDir && fs.existsSync(tmpDir)) {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      }
    }
  );

  registry.then(
    'the command transitions to OPTIMIZATION-VIOLATED and exits with a non-zero exit code',
    () => {
      assert.ok(result, 'Expected verifyQualityGate result');
      assert.equal(result.success, false);
      assert.equal(result.totalFiles, 0);
    }
  );

  registry.then(
    'a deterministic diagnostic identifies the path confinement failure, missing target, or exact function quality violation without scanning unrelated workspace files or modifying disk state',
    () => {
      assert.ok(result, 'Expected verifyQualityGate result');
      const errors = result.targetErrors ?? [];
      assert.ok(errors.length >= 2, `Expected targetErrors, got ${JSON.stringify(errors)}`);
      assert.ok(errors.some((e) => e.includes('PATH_OUTSIDE_WORKSPACE')));
      assert.ok(errors.some((e) => e.includes('TARGET_FILE_NOT_FOUND')));
    }
  );
}
