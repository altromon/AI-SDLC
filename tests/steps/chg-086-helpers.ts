import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import type { QualityBaseline } from '../../packages/core/src/index.js';

export interface Chg086FixtureWorkspace {
  tmpDir: string;
  policyPath: string;
  baselinePath: string;
  reportPath: string;
}

export function createPolicyYaml(ratchetMode = true, minMutationScore = 50): string {
  return [
    'version: "1.0"',
    'project: "CHG-086-BDD"',
    'enforcement_mode: "STRICT"',
    `ratchet_mode: ${ratchetMode ? 'true' : 'false'}`,
    'thresholds:',
    '  mutation_testing:',
    `    min_mutation_score: ${minMutationScore}`,
    '    break_on_regression: true',
    '    report_path: "reports/mutation/mutation.json"',
    '    incremental: true',
    '    packages:',
    '      - "packages/core"',
    '      - "packages/cli"',
    '      - "packages/mcp"',
    '',
  ].join('\n');
}

export function createBaselineJson(mutationScore: number): QualityBaseline {
  return {
    version: '1.0',
    generatedAt: '2026-12-08T00:00:00.000Z',
    totalViolations: 2,
    violations: [
      {
        signature: 'sig-ast-001',
        file: 'packages/core/src/legacy.ts',
        functionName: 'legacyFnA',
        line: 10,
        metric: 'cyclomatic',
        value: 12,
        threshold: 10,
        message: 'Pre-existing AST violation A',
      },
      {
        signature: 'sig-ast-002',
        file: 'packages/cli/src/legacy.ts',
        functionName: 'legacyFnB',
        line: 24,
        metric: 'cognitive',
        value: 18,
        threshold: 15,
        message: 'Pre-existing AST violation B',
      },
    ],
    mutation: {
      score: mutationScore,
      killed: 7,
      survived: 3,
      timeout: 0,
      noCoverage: 0,
      totalMutants: 10,
      packages: {
        'packages/core': { score: mutationScore, totalMutants: 4 },
        'packages/cli': { score: mutationScore, totalMutants: 3 },
        'packages/mcp': { score: mutationScore, totalMutants: 3 },
      },
      updatedAt: '2026-12-08T00:00:00.000Z',
    },
  };
}

export function createStrykerReportJson(killed: number, survived: number): string {
  const makeMutants = (k: number, s: number) => [
    ...Array.from({ length: k }, (_, i) => ({ id: `k-${i}`, status: 'Killed' })),
    ...Array.from({ length: s }, (_, i) => ({ id: `s-${i}`, status: 'Survived' })),
  ];
  const coreK = Math.ceil(killed / 3);
  const cliK = Math.floor(killed / 3);
  const mcpK = killed - coreK - cliK;
  const coreS = Math.ceil(survived / 3);
  const cliS = Math.floor(survived / 3);
  const mcpS = survived - coreS - cliS;
  return JSON.stringify({
    schemaVersion: '1',
    thresholds: { high: 80, low: 60 },
    files: {
      'packages/core/src/engine.ts': { mutants: makeMutants(coreK, coreS) },
      'packages/cli/src/commands/verify.ts': { mutants: makeMutants(cliK, cliS) },
      'packages/mcp/src/server.ts': { mutants: makeMutants(mcpK, mcpS) },
    },
  });
}

export function createChg086Workspace(prefix: string): Chg086FixtureWorkspace {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const policyPath = path.join(tmpDir, 'quality-policy.yaml');
  const baselinePath = path.join(tmpDir, 'quality-baseline.json');
  const reportPath = path.join(tmpDir, 'reports/mutation/mutation.json');
  fs.mkdirSync(path.join(tmpDir, 'reports/mutation'), { recursive: true });
  return { tmpDir, policyPath, baselinePath, reportPath };
}

export function cleanupWorkspace(tmpDir: string): void {
  if (tmpDir && fs.existsSync(tmpDir)) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function setupDisallowedLicenseFixture(tmpDir: string): void {
  fs.writeFileSync(
    path.join(tmpDir, 'license-policy.yaml'),
    'allowed_licenses:\n  - MIT\n  - Apache-2.0\ndenied_licenses:\n  - GPL-3.0-only\n',
    'utf-8'
  );
  fs.writeFileSync(
    path.join(tmpDir, 'package.json'),
    JSON.stringify({ name: 'tmp-pkg', version: '1.0.0', devDependencies: { 'bad-gpl-dep': '1.0.0' } }),
    'utf-8'
  );
  fs.mkdirSync(path.join(tmpDir, 'node_modules/bad-gpl-dep'), { recursive: true });
  fs.writeFileSync(
    path.join(tmpDir, 'node_modules/bad-gpl-dep/package.json'),
    JSON.stringify({ name: 'bad-gpl-dep', version: '1.0.0', license: 'GPL-3.0-only' }),
    'utf-8'
  );
}
