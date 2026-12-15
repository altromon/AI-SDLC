/**
 * Cites: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR, SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
 * Tags: @CHG-087 @FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DoctorService,
  MUTATION_ENGINE_REGISTRY,
  MutationToolsHealthCheck,
} from '../src/index.js';

const createdDirs: string[] = [];

function makeTempDir(prefix = 'ai-sdlc-doc-mut-'): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  createdDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('MutationToolsHealthCheck & DoctorService mutation_tools category (FR-087-02)', () => {
  it('inspects detected stacks and reports missing cargo-mutants at non-blocking warn severity with AISDLC007 remediation', async () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');
    // Also create package.json without stryker config -> must NOT detect stryker-js
    fs.writeFileSync(path.join(root, 'package.json'), '{}', 'utf-8');

    const origPath = process.env.PATH;
    try {
      process.env.PATH = path.join(root, 'empty-bin');
      fs.mkdirSync(path.join(root, 'empty-bin'), { recursive: true });

      const check = new MutationToolsHealthCheck();
      const report = await check.inspect({ rootDir: root, timeout: 1000 });
      expect(report.category).toBe('mutation_tools');
      expect(report.status).toBe('warn');
      expect(report.findings.some((f) => f.id === 'WARN_MUTATION_TOOL_CARGO_MUTANTS_MISSING')).toBe(true);
      const finding = report.findings.find((f) => f.id === 'WARN_MUTATION_TOOL_CARGO_MUTANTS_MISSING');
      expect(finding?.status).toBe('warn');
      expect(finding?.remediation).toBe(MUTATION_ENGINE_REGISTRY.get('cargo-mutants')?.installRemediation);
      expect(report.findings.some((f) => f.id.includes('STRYKER_JS'))).toBe(false);
    } finally {
      process.env.PATH = origPath;
    }
  });

  it('registers mutation_tools category in DoctorService.diagnose', async () => {
    const root = makeTempDir();
    const service = new DoctorService();
    const report = await service.diagnose({ rootDir: root, timeout: 1000 });
    expect(report.categories.some((c) => c.category === 'mutation_tools')).toBe(true);
  });

  it('runs mutation_tools probe asynchronously without starving concurrent toolchain/security probes', async () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'package.json'), '{"name":"tmp-app"}', 'utf-8');
    fs.writeFileSync(path.join(root, 'stryker.config.mjs'), 'export default {};\n', 'utf-8');
    const strykerBinDir = path.join(root, 'node_modules', '@stryker-mutator', 'core', 'bin');
    fs.mkdirSync(strykerBinDir, { recursive: true });
    fs.writeFileSync(
      path.join(strykerBinDir, 'stryker'),
      'setTimeout(() => { console.log("10.1.1"); }, 50);\n',
      'utf-8'
    );

    const service = new DoctorService();
    const report = await service.diagnose({ rootDir: root });
    const toolchain = report.categories.find((c) => c.category === 'toolchain');
    const mutation = report.categories.find((c) => c.category === 'mutation_tools');
    expect(toolchain?.status).toBe('pass');
    expect(mutation?.status).toBe('pass');
  }, 15000);
});
