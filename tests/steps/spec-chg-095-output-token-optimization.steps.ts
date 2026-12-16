/**
 * Cites: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001, SPEC-CHG-095-OUTPUT-TOKEN-OPTIMIZATION
 * Tag: @CHG-095-OUTPUT-TOKEN-OPTIMIZATION @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001 @automated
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

const ROOT_DIR = path.resolve(__dirname, '../..');

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let filesArg: string[] = [];
  let updateBaseline = false;
  let baselineSnapshotBefore: string | null = null;
  let result: (QualityGateResult & { targetErrors?: string[] }) | undefined;

  const setupWorkspace = () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'spec095-'));
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'a.ts'),
      'export function alpha(): number { return 1; }\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'b.ts'),
      'export function beta(): number { return 2; }\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'c.ts'),
      'export function gamma(): number { return 3; }\n',
      'utf-8'
    );
    fs.writeFileSync(path.join(tmpDir, 'README.md'), '# Readme\n', 'utf-8');
    fs.writeFileSync(
      path.join(tmpDir, 'src', 'high-complexity.ts'),
      'export function complex(n: number): number {\n' +
        '  if (n === 1) return 1;\n  if (n === 2) return 2;\n  if (n === 3) return 3;\n' +
        '  if (n === 4) return 4;\n  if (n === 5) return 5;\n  if (n === 6) return 6;\n' +
        '  if (n === 7) return 7;\n  if (n === 8) return 8;\n  if (n === 9) return 9;\n' +
        '  if (n === 10) return 10;\n  if (n === 11) return 11;\n  return 0;\n}\n',
      'utf-8'
    );
    const baselinePath = path.join(tmpDir, 'quality-baseline.json');
    baselineSnapshotBefore = JSON.stringify({ version: '1.0.0', violations: [] });
    fs.writeFileSync(baselinePath, baselineSnapshotBefore, 'utf-8');
    updateBaseline = false;
  };

  const cleanupWorkspace = () => {
    if (tmpDir && fs.existsSync(tmpDir)) {
      fs.rmSync(tmpDir, { recursive: true, force: true });
      tmpDir = '';
    }
  };

  registry.given(
    'a workspace with valid source files and synchronized rules for TERM-095-OUTPUT-TOKEN-OPTIMIZATION',
    () => {
      setupWorkspace();
      filesArg = ['src/a.ts'];
    }
  );

  registry.when('aisdlc verify quality --files is invoked on compliant workspace-confined files', () => {
    try {
      result = verifyQualityGate({
        rootDir: tmpDir,
        files: filesArg,
      } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
        targetErrors?: string[];
      };
    } finally {
      cleanupWorkspace();
    }
  });

  registry.then('only the supplied files are analyzed and the command exits with status 0', () => {
    assert.ok(result);
    assert.equal(result.success, true);
    assert.equal(result.totalFiles, 1);
  });

  registry.then(
    'aisdlc change new emits compact citation-based SDD skeletons without code blocks in design.md',
    () => {
      const designTemplate = fs.readFileSync(
        path.join(ROOT_DIR, 'templates/sdd/design.template.md'),
        'utf-8'
      );
      assert.match(designTemplate, /forbid|no full implementation|contract-only/i);
    }
  );

  registry.given(/^a workspace with targeted file selection "([^"]+)"$/, ([target]) => {
    setupWorkspace();
    if (target === 'single-valid-file') {
      filesArg = ['src/a.ts'];
    } else if (target === 'two-valid-files-patch-boundary') {
      filesArg = ['src/a.ts', 'src/b.ts'];
    } else {
      filesArg = ['src/a.ts', 'src/b.ts', 'src/c.ts'];
    }
  });

  registry.when('aisdlc verify quality --files is executed', () => {
    try {
      result = verifyQualityGate({
        rootDir: tmpDir,
        files: filesArg,
        updateBaseline,
      } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
        targetErrors?: string[];
      };
      if (updateBaseline) {
        const after = fs.readFileSync(path.join(tmpDir, 'quality-baseline.json'), 'utf-8');
        assert.equal(after, baselineSnapshotBefore);
      }
    } finally {
      cleanupWorkspace();
    }
  });

  registry.then(/^the command outcome matches "([^"]+)"$/, ([expected]) => {
    assert.ok(result);
    assert.equal(result.success, expected === 'pass');
    assert.equal(result.totalFiles, filesArg.length);
  });

  registry.given(/^an invalid quality target "([^"]+)"$/, ([target]) => {
    setupWorkspace();
    if (target === 'empty-file-list') {
      filesArg = [];
    } else if (target === 'valid.ts --update-baseline') {
      filesArg = ['src/a.ts'];
      updateBaseline = true;
    } else {
      filesArg = [target];
    }
  });

  registry.then(
    /^the command exits with non-zero status and deterministic diagnostic "([^"]+)"$/,
    ([diagnostic]) => {
      assert.ok(result);
      assert.equal(result.success, false);
      if (diagnostic === 'QUALITY_THRESHOLD_FAILED') {
        assert.ok(result.violations.length > 0);
      } else {
        const errors = result.targetErrors ?? [];
        assert.ok(
          errors.some((e) => e.includes(diagnostic)),
          `Expected diagnostic ${diagnostic} in ${JSON.stringify(errors)}`
        );
      }
    }
  );

  registry.given(
    'a --files argument attempting directory traversal or symlink escape outside the workspace root',
    () => {
      setupWorkspace();
      filesArg = ['../outside-workspace.ts'];
    }
  );

  registry.when('aisdlc verify quality --files validates target confinement', () => {
    try {
      result = verifyQualityGate({
        rootDir: tmpDir,
        files: filesArg,
      } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
        targetErrors?: string[];
      };
    } finally {
      cleanupWorkspace();
    }
  });

  registry.then(
    'execution halts immediately with a non-zero exit code and deterministic confinement error without scanning unrelated files',
    () => {
      assert.ok(result);
      assert.equal(result.success, false);
      assert.equal(result.totalFiles, 0);
      assert.ok((result.targetErrors ?? []).some((e) => e.includes('PATH_OUTSIDE_WORKSPACE')));
    }
  );

  registry.given(
    'a valid workspace-confined file passed with both --files and --update-baseline',
    () => {
      setupWorkspace();
      filesArg = ['src/a.ts'];
      updateBaseline = true;
    }
  );

  registry.when('aisdlc verify quality --files validates invocation invariants', () => {
    try {
      result = verifyQualityGate({
        rootDir: tmpDir,
        files: filesArg,
        updateBaseline,
      } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
        targetErrors?: string[];
      };
      const after = fs.readFileSync(path.join(tmpDir, 'quality-baseline.json'), 'utf-8');
      assert.equal(after, baselineSnapshotBefore);
    } finally {
      cleanupWorkspace();
    }
  });

  registry.then(
    'execution halts immediately with exit code 1 and diagnostic TARGETED_BASELINE_UPDATE_FORBIDDEN without modifying quality-baseline.json',
    () => {
      assert.ok(result);
      assert.equal(result.success, false);
      assert.ok(
        (result.targetErrors ?? []).some((e) => e.includes('TARGETED_BASELINE_UPDATE_FORBIDDEN'))
      );
    }
  );
}
