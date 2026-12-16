/**
 * Cites: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001, SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION
 * Tag: @FR-095-OUTPUT-TOKEN-OPTIMIZATION-001 @SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  scaffoldSddChange,
  verifyQualityGate,
  type QualityGateResult,
} from '../../packages/core/src/index.js';

const ROOT_DIR = path.resolve(__dirname, '../..');

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = '';
  let qualityResult: (QualityGateResult & { targetErrors?: string[] }) | undefined;
  let scaffoldedDir = '';

  registry.given(
    'synchronized cross-IDE agent rules, skills, and SDD templates implementing TERM-095-OUTPUT-TOKEN-OPTIMIZATION',
    () => {
      const testingRule = path.join(ROOT_DIR, '.agent/rules/ai-sdlc-testing.md');
      assert.ok(fs.existsSync(testingRule), 'Expected .agent/rules/ai-sdlc-testing.md to exist');
    }
  );

  registry.given(
    'a workspace with valid source files under the repository root and canonical upstream requirement IDs',
    () => {
      tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb095-nominal-'));
      fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'src', 'valid.ts'),
        'export function add(a: number, b: number): number {\n  return a + b;\n}\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(tmpDir, 'src', 'extra.ts'),
        'export function complex(x: number): number {\n' +
          '  if (x > 1 && x < 10 && x !== 5 && x !== 6 && x !== 7 && x !== 8 && x !== 9 && x !== 2 && x !== 3 && x !== 4 && x !== 0) { return 1; }\n' +
          '  return 0;\n}\n',
        'utf-8'
      );
      fs.mkdirSync(path.join(tmpDir, 'specs', 'product'), { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'specs', 'product', 'fr-001-demo-001.md'),
        '---\nid: FR-001-DEMO-001\ntype: functional-requirement\ntitle: Demo\nstatus: draft\n---\n\n## Requirement\nDemo req.\n',
        'utf-8'
      );
    }
  );

  registry.when(
    'an agent scaffolds a change via aisdlc change new, runs targeted verification via aisdlc verify quality --files <paths...>, and follows the synchronized rules',
    () => {
      try {
        qualityResult = verifyQualityGate({
          rootDir: tmpDir,
          files: ['src/valid.ts'],
        } as Parameters<typeof verifyQualityGate>[0]) as QualityGateResult & {
          targetErrors?: string[];
        };

        const scaffold = scaffoldSddChange({
          rootDir: tmpDir,
          name: 'Lean Demo',
          fromIds: ['FR-001-DEMO-001'],
          profile: 'patch',
        });
        scaffoldedDir = scaffold.changeDir;
      } finally {
        if (tmpDir && fs.existsSync(tmpDir)) {
          fs.rmSync(tmpDir, { recursive: true, force: true });
        }
      }
    }
  );

  registry.then(
    'aisdlc verify quality --files analyzes only the specified workspace-confined files and exits with status 0 when thresholds pass, transitioning to OPTIMIZATION-COMPLIANT',
    () => {
      assert.ok(qualityResult, 'Expected verifyQualityGate result');
      assert.equal(qualityResult.success, true);
      assert.equal(qualityResult.totalFiles, 1);
      assert.equal(qualityResult.targetErrors?.length ?? 0, 0);
    }
  );

  registry.then(
    'aisdlc change new pre-populates compact SDD skeletons with upstream ID citations, forbids full implementation code blocks in design.md, and documents patch sizing for isolated changes touching at most 2 files',
    () => {
      const designTemplate = fs.readFileSync(
        path.join(ROOT_DIR, 'templates/sdd/design.template.md'),
        'utf-8'
      );
      const specsRule = fs.readFileSync(
        path.join(ROOT_DIR, '.agent/rules/ai-sdlc-specs.md'),
        'utf-8'
      );
      assert.match(designTemplate, /forbid|no full implementation|contract-only/i);
      assert.match(specsRule, /patch/i);
      assert.match(specsRule, /<=?\s*2\s*files|at most 2 files/i);
      assert.ok(scaffoldedDir.length > 0, 'Expected scaffoldSddChange to return changeDir');
    }
  );

  registry.then(
    'cross-IDE testing and agent templates enforce non-overlapping QA/Dev test ownership, parameterized test matrices, deterministic CLI offloading, surgical edit_file usage, and compact tabular audit findings without duplicate directives',
    () => {
      const testingRule = fs.readFileSync(
        path.join(ROOT_DIR, '.agent/rules/ai-sdlc-testing.md'),
        'utf-8'
      );
      const codeRule = fs.readFileSync(
        path.join(ROOT_DIR, '.agent/rules/ai-sdlc-code.md'),
        'utf-8'
      );
      const auditorAgent = fs.readFileSync(
        path.join(ROOT_DIR, '.agent/agents/agent-auditor.md'),
        'utf-8'
      );
      assert.match(testingRule, /it\.each|test\.each|parametrize|\[Theory\]/);
      assert.match(testingRule, /require_function_unit_tests|non-overlapping|ownership/i);
      assert.match(codeRule, /edit_file/);
      assert.match(auditorAgent, /tabular|Severity.*Location/i);
    }
  );
}
