/**
 * Unit tests for PDaC Wave A helper functions (TSK-083-01, TSK-083-02, TSK-083-03)
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  compareCodePoints,
  contentDigestBytes,
  contentDigestFile,
  createPdacSchemaRegistry,
  dedupeDiagnostics,
  escapeRfc6901Token,
  formatRfc6901Pointer,
  parseSafeYamlObject,
  scanSafeYamlPreLexer,
  sortDiagnostics,
} from '../../../packages/core/src/index.js';
import { runPdacRecite } from '../../../packages/cli/src/commands/pdac.js';

describe('PDaC Wave A Helpers', () => {
  it('escapeRfc6901Token and formatRfc6901Pointer escape ~ and /', () => {
    expect(escapeRfc6901Token('a/b~c')).toBe('a~1b~0c');
    expect(formatRfc6901Pointer([])).toBe('');
    expect(formatRfc6901Pointer(['foo', 1])).toBe('/foo/1');
  });

  it('compareCodePoints, sortDiagnostics, and dedupeDiagnostics are deterministic', () => {
    expect(compareCodePoints('a', 'b')).toBe(-1);
    expect(compareCodePoints('b', 'a')).toBe(1);
    expect(compareCodePoints('a', 'a')).toBe(0);
    expect(compareCodePoints('a', 'ab')).toBe(-1);

    const diags = [
      { code: 'PRODUCT009', severity: 'error' as const, file: 'b.md', message: 'm2' },
      { code: 'PRODUCT001', severity: 'error' as const, file: 'a.md', message: 'm1' },
      { code: 'PRODUCT001', severity: 'error' as const, file: 'a.md', message: 'm1' },
    ];
    const sorted = sortDiagnostics(diags);
    expect(sorted[0].file).toBe('a.md');
    expect(dedupeDiagnostics(diags)).toHaveLength(2);
  });

  it('scanSafeYamlPreLexer and parseSafeYamlObject enforce fail-closed YAML parsing', () => {
    expect(scanSafeYamlPreLexer('id: FR-1\n', 'fr.md')).toHaveLength(0);
    expect(scanSafeYamlPreLexer('x'.repeat(257 * 1024), 'big.md')[0]?.code).toBe('PRODUCT001');
    const ok = parseSafeYamlObject('id: FR-1\ntitle: "Safe"', 'fr.md');
    expect(ok.ok).toBe(true);
    expect(ok.data?.id).toBe('FR-1');
  });

  it('createPdacSchemaRegistry validates v1alpha2 artifacts and task-plan', () => {
    const registry = createPdacSchemaRegistry(process.cwd());
    expect(registry.supportedKinds()).toContain('task-plan');
    expect(registry.supportedKinds()).toContain('quality-requirement');
    expect(registry.getSchema('functional-requirement')).not.toBeNull();
    expect(registry.getSchema('nonexistent')).toBeNull();

    const invalid = registry.validate('functional-requirement', { id: 'BAD' });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(0);

    const unknown = registry.validate('nonexistent', {});
    expect(unknown.valid).toBe(false);
  });

  it('contentDigestFile matches contentDigestBytes', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-digest-'));
    try {
      const file = path.join(dir, 'sample.md');
      fs.writeFileSync(file, 'hello\r\nworld\r\n', 'latin1');
      expect(contentDigestFile(file)).toBe(contentDigestBytes(Buffer.from('hello\nworld\n', 'latin1')));
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('runPdacRecite returns exitCode 1 when invoked in non-git temp dir', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-cli-recite-'));
    try {
      expect(runPdacRecite(undefined, { root: dir, json: true })).toBe(1);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
