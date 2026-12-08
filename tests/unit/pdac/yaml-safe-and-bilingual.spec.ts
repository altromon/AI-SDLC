/**
 * RED Unit Tests for Fail-Closed YAML Pre-Lexer, RFC 6901 Pointer, Fence/Comment Stripping & Bilingual Headings
 * Cites: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING, FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS, TSK-083-02
 */

import { describe, expect, it } from 'vitest';
import * as core from '../../../packages/core/src/index.js';

describe('@SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING: Fail-Closed YAML Pre-Lexer & RFC 6901', () => {
  it('rejects sub-256KiB Billion-Laughs anchor/alias bomb before yaml.load with PRODUCT001', () => {
    const parseSafe = (core as Record<string, unknown>).parseSafeYamlFrontmatter as
      | ((content: string, file: string) => { ok: boolean; diagnostics: Array<{ code: string; field?: string }> })
      | undefined;
    expect(typeof parseSafe).toBe('function');
    const bomb = [
      '---',
      'id: FR-083-BOMB',
      'a: &a ["lol","lol","lol","lol","lol"]',
      'b: &b [*a, *a, *a, *a, *a]',
      'c: &c [*b, *b, *b, *b, *b]',
      '---',
      '# Body',
    ].join('\n');
    const res = parseSafe!(bomb, 'specs/product/fr-083-bomb.md');
    expect(res.ok).toBe(false);
    expect(res.diagnostics.some((d) => d.code === 'PRODUCT001')).toBe(true);
  });

  it('rejects <<: merge key, !tag, duplicate keys, and __proto__/constructor/prototype with PRODUCT001', () => {
    const parseSafe = (core as Record<string, unknown>).parseSafeYamlFrontmatter as
      | ((content: string, file: string) => { ok: boolean; diagnostics: Array<{ code: string }> })
      | undefined;
    expect(typeof parseSafe).toBe('function');

    const cases = [
      '---\nid: FR-1\n<<: *base\n---\n',
      '---\nid: FR-1\npayload: !custom foo\n---\n',
      '---\nid: FR-1\nid: FR-2\n---\n',
      '---\nid: FR-1\n__proto__: { polluted: true }\n---\n',
      '---\nid: FR-1\nconstructor: evil\n---\n',
    ];
    for (const raw of cases) {
      const res = parseSafe!(raw, 'specs/product/fr-bad.md');
      expect(res.ok).toBe(false);
      expect(res.diagnostics[0]?.code).toBe('PRODUCT001');
    }
  });

  it('allows quoted &, *, !, <<: inside strings, block scalars, and # comments', () => {
    const parseSafe = (core as Record<string, unknown>).parseSafeYamlFrontmatter as
      | ((content: string, file: string) => { ok: boolean; data?: Record<string, unknown>; diagnostics: unknown[] })
      | undefined;
    expect(typeof parseSafe).toBe('function');

    const valid = [
      '---',
      'id: FR-083-SAFE',
      "title: 'R&D *v1* !ok <<:'",
      'notes: |',
      '  &anchor *alias !tag',
      '# comment with &anchor *alias !tag',
      '---',
      '# Body',
    ].join('\n');
    const res = parseSafe!(valid, 'specs/product/fr-083-safe.md');
    expect(res.ok).toBe(true);
    expect(res.diagnostics).toHaveLength(0);
    expect(res.data?.title).toBe('R&D *v1* !ok <<:'.trim());
  });

  it('escapes RFC 6901 JSON Pointer tokens (~ -> ~0, / -> ~1)', () => {
    const formatPtr = (core as Record<string, unknown>).formatRfc6901Pointer as
      | ((segments: Array<string | number>) => string)
      | undefined;
    expect(typeof formatPtr).toBe('function');
    expect(formatPtr!(['a/b', 'c~d', 0])).toBe('/a~1b/c~0d/0');
  });

  it('strips fenced code blocks (``` and ~~~) and HTML comments via stripCodeFencesAndHtmlComments', () => {
    const strip = (core as Record<string, unknown>).stripCodeFencesAndHtmlComments as ((md: string) => string) | undefined;
    expect(typeof strip).toBe('function');
    const input = [
      '## Requirement',
      '<!-- ## Hidden Heading -->',
      '```markdown',
      '## Code Heading',
      '```',
      '~~~',
      '## Tilde Heading',
      '~~~',
      '## Rationale',
    ].join('\n');
    const out = strip!(input);
    expect(out).toContain('## Requirement');
    expect(out).toContain('## Rationale');
    expect(out).not.toContain('## Hidden Heading');
    expect(out).not.toContain('## Code Heading');
    expect(out).not.toContain('## Tilde Heading');
  });

  it('accepts homogeneous en or es ## headings and emits PRODUCT009 / AISDLC001 on missing/mixed headings', () => {
    const validateBilingual = (core as Record<string, unknown>).validateBilingualSections as
      | ((type: string, body: string, file: string) => Array<{ code: string }>)
      | undefined;
    expect(typeof validateBilingual).toBe('function');

    expect(validateBilingual!('functional-requirement', '## Requirement\nok\n## Rationale\nok\n', 'fr.md')).toHaveLength(0);
    expect(validateBilingual!('functional-requirement', '## Requisito\nok\n## Justificación\nok\n', 'fr.md')).toHaveLength(0);

    const mixed = validateBilingual!('functional-requirement', '## Requirement\nok\n## Justificación\nok\n', 'fr.md');
    expect(mixed.some((d) => d.code === 'AISDLC001')).toBe(true);

    const missing = validateBilingual!('functional-requirement', '## Requirement\nok\n', 'fr.md');
    expect(missing.some((d) => d.code === 'PRODUCT009')).toBe(true);
  });
});
