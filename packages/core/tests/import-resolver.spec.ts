/**
 * Cites: FR-066-MULTILANG-GRAPH-RESOLUTION-001, SEC-REQ-065-CODE-GRAPH-FS-JAIL-001
 * Tag: @CHG-066-MULTILANG-CODE-GRAPH-RESOLUTION @TSK-066003
 */
import { describe, expect, it } from 'vitest';
import type { CodeGraphNode } from '../src/code-graph/types.js';
import {
  detectLangFromPath,
  dispatchLangResolver,
  findRustCrateSrcDir,
  inferEdgeKind,
  loadResolverManifests,
  matchAliasPattern,
  matchPythonCandidates,
  matchRustModuleParts,
  matchTsCandidate,
  normalizeAliasTargets,
  parseGoModPrefix,
  parseTsConfigPaths,
  readConfinedManifest,
  resolveCppInclude,
  resolveCsharpUsing,
  resolveGoImport,
  resolveImportTarget,
  resolveJavaImport,
  resolvePythonImport,
  resolveRelativePythonImport,
  resolveRustImport,
  resolveTsAlias,
  resolveTsJsImport,
  sanitizeRelativeCandidate,
} from '../src/code-graph/import-resolver.js';

function makeNode(relPath: string, language: string): CodeGraphNode {
  return {
    path: relPath,
    language,
    extractor: 'test',
    mtimeMs: 1,
    sha256: 'abc',
    symbols: [],
    imports: [],
  };
}

describe('TSK-066003: import-resolver unit coverage (import-resolver.spec.ts)', () => {
  const nodes: Record<string, CodeGraphNode> = {
    'src/app.mts': makeNode('src/app.mts', 'typescript'),
    'src/utils/helper.cts': makeNode('src/utils/helper.cts', 'typescript'),
    'src/pkg/__init__.py': makeNode('src/pkg/__init__.py', 'python'),
    'src/pkg/helper.py': makeNode('src/pkg/helper.py', 'python'),
    'src/pkg/sub/mod.py': makeNode('src/pkg/sub/mod.py', 'python'),
    'internal/auth/auth.go': makeNode('internal/auth/auth.go', 'go'),
    'rust_crate/src/lib.rs': makeNode('rust_crate/src/lib.rs', 'rust'),
    'rust_crate/src/auth.rs': makeNode('rust_crate/src/auth.rs', 'rust'),
    'rust_crate/src/utils/mod.rs': makeNode('rust_crate/src/utils/mod.rs', 'rust'),
    'cpp/main.cpp': makeNode('cpp/main.cpp', 'cpp'),
    'cpp/local.h': makeNode('cpp/local.h', 'cpp'),
    'java/com/example/Helper.java': makeNode('java/com/example/Helper.java', 'java'),
    'csharp/Utils/Helper.cs': makeNode('csharp/Utils/Helper.cs', 'csharp'),
  };

  it('resolves Python relative (.helper, ..pkg) and absolute package/__init__.py imports', () => {
    expect(resolvePythonImport('src/pkg/sub/mod.py', '.helper', nodes)).toBeNull();
    expect(resolvePythonImport('src/pkg/sub/mod.py', '..helper', nodes)).toBe('src/pkg/helper.py');
    expect(resolvePythonImport('src/pkg/sub/mod.py', '..', nodes)).toBe('src/pkg/__init__.py');
    expect(resolvePythonImport('src/pkg/sub/mod.py', 'src.pkg', nodes)).toBe('src/pkg/__init__.py');
  });

  it('resolves Go module-prefixed imports deterministically from in-memory nodes', () => {
    expect(resolveGoImport('example.com/app/internal/auth', nodes, 'example.com/app')).toBe('internal/auth/auth.go');
    expect(resolveGoImport('fmt', nodes, 'example.com/app')).toBeNull();
  });

  it('resolves Rust mod, crate::, and super:: imports', () => {
    expect(resolveRustImport('rust_crate/src/lib.rs', 'mod::auth', nodes)).toBe('rust_crate/src/auth.rs');
    expect(resolveRustImport('rust_crate/src/lib.rs', 'crate::auth::login', nodes)).toBe('rust_crate/src/auth.rs');
    expect(resolveRustImport('rust_crate/src/auth.rs', 'super::utils', nodes)).toBe('rust_crate/src/utils/mod.rs');
  });

  it('resolves C/C++ relative #include and infers include edge kind', () => {
    expect(resolveCppInclude('cpp/main.cpp', 'local.h', nodes)).toBe('cpp/local.h');
    expect(inferEdgeKind('cpp', false)).toBe('include');
    expect(inferEdgeKind('c', false)).toBe('include');
  });

  it('resolves Java and C# imports/usings via suffix/namespace matching', () => {
    expect(resolveJavaImport('com.example.Helper', nodes)).toBe('java/com/example/Helper.java');
    expect(resolveCsharpUsing('App.Utils', nodes)).toBe('csharp/Utils/Helper.cs');
  });

  it('resolves TypeScript .mts/.cts, tsconfig paths, and re-export edge kind', () => {
    const tsPaths = Object.assign(Object.create(null), { '@utils/*': ['src/utils/*'] }) as Record<string, string[]>;
    expect(resolveTsJsImport('src/app.mts', '@utils/helper.cts', nodes, tsPaths)).toBe('src/utils/helper.cts');
    expect(inferEdgeKind('typescript', true)).toBe('re-export');
    expect(inferEdgeKind('typescript', false)).toBe('import');
  });

  it('@security: sanitizeRelativeCandidate normalizes backslashes and rejects null bytes, .., leading /, and Windows drives before join', () => {
    expect(sanitizeRelativeCandidate('src\\pkg\\helper.py')).toBe('src/pkg/helper.py');
    expect(sanitizeRelativeCandidate('a\0b')).toBeNull();
    expect(sanitizeRelativeCandidate('../../etc/passwd')).toBeNull();
    expect(sanitizeRelativeCandidate('foo\\..\\bar')).toBeNull();
    expect(sanitizeRelativeCandidate('/etc/passwd')).toBeNull();
    expect(sanitizeRelativeCandidate('C:\\Windows\\System32')).toBeNull();
    expect(sanitizeRelativeCandidate('C:/Windows/System32')).toBeNull();

    expect(resolveImportTarget('src/app.mts', '../../etc/passwd', nodes)).toBeNull();
    expect(resolveImportTarget('src/app.mts', 'C:\\Windows\\System32', nodes)).toBeNull();
  });

  it('covers import-resolver helper functions directly', () => {
    expect(detectLangFromPath('a.py')).toBe('python');
    expect(detectLangFromPath('a.cpp')).toBe('cpp');
    expect(parseGoModPrefix('module example.com/app\ngo 1.22')).toBe('example.com/app');
    const paths = parseTsConfigPaths('{"compilerOptions":{"baseUrl":".","paths":{"@utils/*":["src/utils/*"],"__proto__":["bad/*"]}}}');
    expect(paths?.['@utils/*']).toEqual(['src/utils/*']);
    expect(Object.hasOwn(paths!, '__proto__')).toBe(false);
    expect(resolveTsAlias('@utils/helper.cts', nodes, paths!)).toBe('src/utils/helper.cts');
    expect(normalizeAliasTargets(['./src/utils/*'], '.')).toEqual(['src/utils/*']);
    expect(matchAliasPattern('@utils/*', '@utils/helper.cts', ['src/utils/*'], nodes)).toBe('src/utils/helper.cts');
    expect(resolveRelativePythonImport('src/pkg/sub/mod.py', '..helper', nodes)).toBe('src/pkg/helper.py');
    expect(dispatchLangResolver('python', 'src/pkg/sub/mod.py', '..helper', nodes)).toBe('src/pkg/helper.py');
    expect(matchTsCandidate('src/app.mts', nodes)).toBe('src/app.mts');
    expect(matchPythonCandidates('src/pkg', nodes)).toBe('src/pkg/__init__.py');
    expect(findRustCrateSrcDir('rust_crate/src/auth.rs', nodes)).toBe('rust_crate/src');
    expect(matchRustModuleParts('rust_crate/src', ['auth'], nodes)).toBe('rust_crate/src/auth.rs');
    expect(readConfinedManifest('.', '../outside.json')).toBeNull();
    expect(loadResolverManifests('.')).toBeDefined();
  });
});
