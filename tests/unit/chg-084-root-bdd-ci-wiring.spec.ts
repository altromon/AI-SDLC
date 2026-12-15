/**
 * AI-SDLC: CHG-084 RED Test Suite — Root BDD & CI Pipeline Wiring
 * Cites: TSK-084-06, FR-084-04-ROOT-BDD-CI-WIRING, SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
 * Tag: @FR-084-04-ROOT-BDD-CI-WIRING @SEC-REQ-084-03 @CHG-084
 */

import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '../..');

describe('@FR-084-04 @TSK-084-06: Root BDD & CI Pipeline Wiring', () => {
  it('vitest.config.ts includes tests/steps/**/*.spec.ts', () => {
    const vitestConfig = fs.readFileSync(path.join(REPO_ROOT, 'vitest.config.ts'), 'utf-8');
    expect(vitestConfig).toContain('tests/steps/**/*.spec.ts');
  });

  it('package.json test:bdd chains tests/steps and examples/sentinel-core/tests/steps with --no-file-parallelism and && (no || true)', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf-8')) as {
      scripts?: Record<string, string>;
    };
    const testBdd = pkg.scripts?.['test:bdd'] ?? '';
    expect(testBdd).toContain('tests/steps');
    expect(testBdd).toContain('examples/sentinel-core/tests/steps');
    expect(testBdd).toContain('--no-file-parallelism');
    expect(testBdd).toContain('&&');
    expect(testBdd).not.toContain('|| true');
  });

  it('.github/workflows/ci.yml executes pnpm run test:bdd strictly before verify all without continue-on-error', () => {
    const ciYml = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'ci.yml'), 'utf-8');
    const bddIdx = ciYml.indexOf('pnpm run test:bdd');
    const verifyAllIdx = ciYml.indexOf('verify all');

    expect(bddIdx).toBeGreaterThan(-1);
    expect(verifyAllIdx).toBeGreaterThan(-1);
    expect(bddIdx).toBeLessThan(verifyAllIdx);

    const bddWindow = ciYml.slice(Math.max(0, bddIdx - 120), bddIdx + 120);
    expect(bddWindow).not.toContain('continue-on-error: true');
  });
});
