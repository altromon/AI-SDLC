/**
 * Cites: FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR, SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
 * Tags: @CHG-087 @FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR @SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT @security
 */
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  MUTATION_ENGINE_IDS,
  MUTATION_ENGINE_REGISTRY,
  buildSafeMutationEnvironment,
  detectMutationEngineTargets,
  detectMutationEngines,
  probeExternalBinaryAsync,
  probeMutationEngineAvailability,
  probeMutationEngineAvailabilityAsync,
  resolveMutationEngineReportPath,
  resolveSafeMutationBinary,
  runMutationEngine,
  shouldRunMutationEngine,
} from '../src/index.js';

const createdDirs: string[] = [];

function makeTempDir(prefix = 'ai-sdlc-runner-'): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  createdDirs.push(dir);
  return fs.realpathSync(dir);
}

afterEach(() => {
  while (createdDirs.length > 0) {
    const dir = createdDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('MUTATION_ENGINE_REGISTRY & 3-state execution matrix (FR-087-02)', () => {
  it('exposes a prototype-safe ReadonlyMap registry for all 6 engines', () => {
    expect(MUTATION_ENGINE_REGISTRY instanceof Map).toBe(true);
    expect(MUTATION_ENGINE_REGISTRY.size).toBe(6);
    for (const id of MUTATION_ENGINE_IDS) {
      expect(MUTATION_ENGINE_REGISTRY.has(id)).toBe(true);
    }
    expect(MUTATION_ENGINE_REGISTRY.get('cargo-mutants')?.staticArgs).toEqual(['mutants']);
    expect(MUTATION_ENGINE_REGISTRY.get('cargo-mutants')?.acceptableExitCodes).toEqual([0, 2, 3]);
    expect(MUTATION_ENGINE_REGISTRY.get('gremlins')?.acceptableExitCodes).toEqual([0, 10]);
  });

  it('implements deterministic 3-state shouldRunMutationEngine precedence', () => {
    expect(shouldRunMutationEngine({ run: true }, true)).toBe(true);
    expect(shouldRunMutationEngine({ run: false }, false)).toBe(false);
    expect(shouldRunMutationEngine({ reportPath: 'reports/mutation/mutation.json' }, false)).toBe(false);
    expect(shouldRunMutationEngine({ incremental: true }, true)).toBe(true);
    expect(shouldRunMutationEngine({ mutate: 'src/**/*.ts' }, true)).toBe(true);
    expect(shouldRunMutationEngine({}, true)).toBe(false);
    expect(shouldRunMutationEngine({}, false)).toBe(true);
  });
});

describe('detectMutationEngineTargets & resolveMutationEngineReportPath (FR-087-02 / SEC-REQ-087-01)', () => {
  it('detects polyglot stacks up to depth 3 in canonical order and tracks confined stackRoot', () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'package.json'), '{}', 'utf-8');
    fs.writeFileSync(path.join(root, 'stryker.config.mjs'), 'export default {};', 'utf-8');
    fs.mkdirSync(path.join(root, 'services/api'), { recursive: true });
    fs.writeFileSync(path.join(root, 'services/api/pyproject.toml'), '[project]\nname="api"\n', 'utf-8');
    fs.mkdirSync(path.join(root, 'crates/core'), { recursive: true });
    fs.writeFileSync(path.join(root, 'crates/core/Cargo.toml'), '[package]\nname="core"\n', 'utf-8');

    // Excluded directories must be ignored even if they contain markers
    fs.mkdirSync(path.join(root, 'fixtures/java'), { recursive: true });
    fs.writeFileSync(path.join(root, 'fixtures/java/pom.xml'), '<project/>', 'utf-8');
    fs.mkdirSync(path.join(root, 'mutants.out/nested'), { recursive: true });
    fs.writeFileSync(path.join(root, 'mutants.out/nested/go.mod'), 'module x', 'utf-8');

    const targets = detectMutationEngineTargets(root);
    expect(targets.map((t) => t.engine)).toEqual(['stryker-js', 'mutmut', 'cargo-mutants']);
    expect(detectMutationEngines(root)).toEqual(['stryker-js', 'mutmut', 'cargo-mutants']);
    expect(targets.find((t) => t.engine === 'mutmut')?.stackRoot).toBe(path.join(root, 'services/api'));
    expect(targets.find((t) => t.engine === 'cargo-mutants')?.stackRoot).toBe(path.join(root, 'crates/core'));
  });

  it('requires both package.json and Stryker config for stryker-js detection', () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'package.json'), '{}', 'utf-8');
    expect(detectMutationEngines(root)).toEqual([]);
  });

  it('resolves timestamped PITest/Stryker.NET report dirs filtering empty subdirs before reverse-sorting', () => {
    const root = makeTempDir();
    const stackRoot = path.join(root, 'java-svc');
    const pitBase = path.join(stackRoot, 'target/pit-reports');
    fs.mkdirSync(path.join(pitBase, '202612090100'), { recursive: true });
    fs.writeFileSync(path.join(pitBase, '202612090100/mutations.xml'), '<mutations/>', 'utf-8');
    // Newer timestamped dir WITHOUT mutations.xml must NOT shadow the valid one
    fs.mkdirSync(path.join(pitBase, '202612109999'), { recursive: true });

    const resolved = resolveMutationEngineReportPath('pitest', root, stackRoot);
    expect(resolved).toBe(path.join(pitBase, '202612090100/mutations.xml'));
  });
});

describe('SEC-REQ-087-01 trusted PATH, sanitized env, Windows .exe guard, and freshness check', () => {
  it('buildSafeMutationEnvironment strips workspace PATH entries, relative/dot entries, ComSpec, and loader vars', () => {
    const root = makeTempDir();
    const origPath = process.env.PATH;
    const origComSpec = process.env.ComSpec;
    const origNodeOpts = process.env.NODE_OPTIONS;

    try {
      const workspaceBin = path.join(root, 'bin');
      fs.mkdirSync(workspaceBin, { recursive: true });
      const sep = path.delimiter;
      process.env.PATH = `${workspaceBin}${sep}.${sep}./rel${sep}${path.dirname(process.execPath)}`;
      process.env.ComSpec = 'C:\\Windows\\System32\\cmd.exe';
      process.env.NODE_OPTIONS = '--require ./evil.js';

      const env = buildSafeMutationEnvironment(root);
      expect(env.ComSpec).toBeUndefined();
      expect(env.COMSPEC).toBeUndefined();
      expect(env.NODE_OPTIONS).toBeUndefined();
      const envPath = env.PATH ?? env.Path ?? '';
      const entries = envPath.split(sep).filter(Boolean);
      expect(entries).not.toContain(workspaceBin);
      expect(entries).not.toContain('.');
      expect(entries).not.toContain('./rel');
      expect(entries).toContain(path.dirname(process.execPath));
    } finally {
      process.env.PATH = origPath;
      if (origComSpec === undefined) delete process.env.ComSpec;
      else process.env.ComSpec = origComSpec;
      if (origNodeOpts === undefined) delete process.env.NODE_OPTIONS;
      else process.env.NODE_OPTIONS = origNodeOpts;
    }
  });

  it('resolveSafeMutationBinary rejects workspace-local shims and .cmd/.bat launchers', () => {
    const root = makeTempDir();
    const localBin = path.join(root, 'bin');
    fs.mkdirSync(localBin, { recursive: true });
    fs.writeFileSync(path.join(localBin, 'mutmut'), '#!/bin/sh\necho pwn', 'utf-8');
    fs.writeFileSync(path.join(localBin, 'mutmut.exe'), 'fake', 'utf-8');
    fs.writeFileSync(path.join(localBin, 'mvn.cmd'), '@echo off', 'utf-8');

    const origPath = process.env.PATH;
    try {
      process.env.PATH = localBin;
      expect(resolveSafeMutationBinary('mutmut', root)).toBeUndefined();
      expect(resolveSafeMutationBinary('mvn', root)).toBeUndefined();
    } finally {
      process.env.PATH = origPath;
    }
  });

  it('probeMutationEngineAvailability and runMutationEngine fail closed when tool is missing on trusted PATH', async () => {
    const root = makeTempDir();
    fs.writeFileSync(path.join(root, 'Cargo.toml'), '[package]\nname="app"\n', 'utf-8');
    const origPath = process.env.PATH;
    try {
      process.env.PATH = path.join(root, 'bin');
      fs.mkdirSync(path.join(root, 'bin'), { recursive: true });
      const probe = probeMutationEngineAvailability('cargo-mutants', root, { stackRoot: root, timeout: 1000 });
      expect(probe.available).toBe(false);
      expect(probe.remediation).toContain('cargo install cargo-mutants');

      const asyncProbe = await probeMutationEngineAvailabilityAsync('cargo-mutants', root, { stackRoot: root, timeout: 1000 });
      expect(asyncProbe.available).toBe(false);
      expect(asyncProbe.remediation).toContain('cargo install cargo-mutants');

      const directAsync = await probeExternalBinaryAsync(process.execPath, ['--version'], root, root, 2000);
      expect(directAsync.ok).toBe(true);

      const runRes = runMutationEngine('cargo-mutants', root, { run: true }, root);
      expect(runRes.success).toBe(false);
      expect(runRes.error).toMatch(/cargo-mutants/i);
    } finally {
      process.env.PATH = origPath;
    }
  });

  it('enforces shell: false across every spawnSync invocation in mutation-runner.ts', () => {
    if (process.cwd().includes('.stryker-tmp')) return;
    const runnerSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'packages/core/src/verifiers/mutation-runner.ts'),
      'utf-8'
    );
    const spawnCalls = runnerSrc.match(/spawnSync\([\s\S]*?\}\);/g) ?? [];
    expect(spawnCalls.length).toBeGreaterThanOrEqual(3);
    for (const call of spawnCalls) {
      expect(call).toContain('shell: false');
      expect(call).not.toContain('shell: true');
    }
    expect(runnerSrc).not.toMatch(/\bexecSync\b|\bexec\(/);
  });
});
