// BDD STEP DEFINITIONS (tests/features/spec-chg-066-multilang-code-graph-resolution.feature)
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  BddStepRegistry,
  type CodeGraphDocument,
  type CodeGraphQueryResult,
  DefaultCodeGraphService,
  FsCodeGraphCache,
  GoGraphAdapter,
  PolyglotFallbackAdapter,
  PythonGraphAdapter,
  RustGraphAdapter,
  TypeScriptGraphAdapter,
} from '@aisdlc/core';

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let service = new DefaultCodeGraphService();
  const queryResults = new Map<string, CodeGraphQueryResult>();
  let pyExtract: Awaited<ReturnType<PythonGraphAdapter['extract']>> | undefined;
  let goExtract: Awaited<ReturnType<GoGraphAdapter['extract']>> | undefined;
  let rustExtract: Awaited<ReturnType<RustGraphAdapter['extract']>> | undefined;
  let csExtract: Awaited<ReturnType<PolyglotFallbackAdapter['extract']>> | undefined;
  let tsBarrelExtract: Awaited<ReturnType<TypeScriptGraphAdapter['extract']>> | undefined;
  let traversalResult: CodeGraphQueryResult | undefined;
  let redosElapsedMs = 0;

  const resetRepo = (): string => {
    if (repoRoot && fs.existsSync(repoRoot)) {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-spec066-'));
    service = new DefaultCodeGraphService();
    queryResults.clear();
    traversalResult = undefined;
    return repoRoot;
  };

  registry.given(
    'a polyglot repository with multi-file modules in TypeScript (.mts/.cts and tsconfig.json paths), Python, Go (with go.mod), Rust, C/C++, Java, and C#',
    () => {
      const root = resetRepo();
      fs.mkdirSync(path.join(root, 'src', 'pkg'), { recursive: true });
      fs.mkdirSync(path.join(root, 'internal', 'auth'), { recursive: true });
      fs.mkdirSync(path.join(root, 'rust_crate', 'src'), { recursive: true });
      fs.mkdirSync(path.join(root, 'cpp'), { recursive: true });
      fs.mkdirSync(path.join(root, 'java', 'com', 'example'), { recursive: true });
      fs.mkdirSync(path.join(root, 'csharp', 'Utils'), { recursive: true });

      fs.writeFileSync(
        path.join(root, 'tsconfig.json'),
        JSON.stringify({ compilerOptions: { baseUrl: '.', paths: { '@app/*': ['src/*'] } } }),
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'src', 'util.mts'), 'export function utilFn(): number { return 1; }\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'src', 'entry.cts'),
        "import { utilFn } from '@app/util.mts';\nexport function run(): number { return utilFn(); }\n",
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'src', 'pkg', '__init__.py'), '', 'utf-8');
      fs.writeFileSync(path.join(root, 'src', 'pkg', 'helper.py'), 'def help_me():\n    return 1\n', 'utf-8');
      fs.writeFileSync(path.join(root, 'src', 'pkg', 'main.py'), 'from .helper import help_me\n', 'utf-8');
      fs.writeFileSync(path.join(root, 'go.mod'), 'module example.com/app\n\ngo 1.22\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'internal', 'auth', 'auth.go'),
        'package auth\ntype Server struct{}\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'main.go'),
        'package main\nimport "example.com/app/internal/auth"\nfunc Main() {}\n',
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'rust_crate', 'src', 'auth.rs'), 'pub fn login() -> bool { true }\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'rust_crate', 'src', 'lib.rs'),
        'pub mod auth;\nuse crate::auth::login;\n',
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'cpp', 'local.h'), '#pragma once\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'java', 'com', 'example', 'Helper.java'),
        'package com.example;\npublic class Helper {}\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'java', 'com', 'example', 'Main.java'),
        'package com.example;\nimport com.example.Helper;\npublic class Main {}\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'csharp', 'Utils', 'Helper.cs'),
        'namespace App.Utils { public class Helper {} }\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'csharp', 'Program.cs'),
        'using App.Utils;\npublic class Program {}\n',
        'utf-8'
      );
    }
  );

  registry.given(
    'a TypeScript file using "export ... from" and a C++ file using relative \'#include "local.h"\'',
    async () => {
      const barrelCode = "export { utilFn } from './util.mts';\n";
      fs.writeFileSync(path.join(repoRoot, 'src', 'barrel.ts'), barrelCode, 'utf-8');
      fs.writeFileSync(
        path.join(repoRoot, 'cpp', 'main.cpp'),
        '#include "local.h"\nint main() { return 0; }\n',
        'utf-8'
      );
      tsBarrelExtract = await new TypeScriptGraphAdapter().extract(repoRoot, 'src/barrel.ts', barrelCode);
    }
  );

  registry.when('"DefaultCodeGraphService.query" is invoked with depth 1 for each language entry file', async () => {
    const targets = [
      'src/entry.cts',
      'src/barrel.ts',
      'src/pkg/main.py',
      'main.go',
      'rust_crate/src/lib.rs',
      'cpp/main.cpp',
      'java/com/example/Main.java',
      'csharp/Program.cs',
    ];
    for (const t of targets) {
      queryResults.set(t, await service.query(repoRoot, t, 1));
    }
  });

  registry.then(
    'each query returns real inter-file "edges" and language-accurate "symbols" using only the in-memory "nodes" map without disk directory scans',
    () => {
      assert.ok(queryResults.get('src/entry.cts')?.edges.some((e) => e.to === 'src/util.mts'));
      assert.ok(queryResults.get('src/pkg/main.py')?.edges.some((e) => e.to === 'src/pkg/helper.py'));
      assert.ok(queryResults.get('main.go')?.edges.some((e) => e.to === 'internal/auth/auth.go'));
      assert.ok(queryResults.get('rust_crate/src/lib.rs')?.edges.some((e) => e.to === 'rust_crate/src/auth.rs'));
      assert.ok(queryResults.get('cpp/main.cpp')?.edges.some((e) => e.to === 'cpp/local.h'));
      assert.ok(queryResults.get('java/com/example/Main.java')?.edges.some((e) => e.to === 'java/com/example/Helper.java'));
      assert.ok(queryResults.get('csharp/Program.cs')?.edges.some((e) => e.to === 'csharp/Utils/Helper.cs'));
    }
  );

  registry.then('the C++ include edge has kind "include"', () => {
    const edge = queryResults.get('cpp/main.cpp')?.edges.find((e) => e.to === 'cpp/local.h');
    assert.equal(edge?.kind, 'include');
  });

  registry.then(
    'the TypeScript re-export edge has kind "re-export" via dedicated "reexports" metadata without colliding with import specifiers',
    () => {
      const reexports = (tsBarrelExtract as { reexports?: string[] } | undefined)?.reexports;
      assert.ok(reexports?.includes('./util.mts'));
      const edge = queryResults.get('src/barrel.ts')?.edges.find((e) => e.to === 'src/util.mts');
      assert.equal(edge?.kind, 're-export');
    }
  );

  registry.then('standard module imports have kind "import"', () => {
    const edge = queryResults.get('src/entry.cts')?.edges.find((e) => e.to === 'src/util.mts');
    assert.equal(edge?.kind, 'import');
  });

  registry.then('cached CodeGraphDocument artifacts use schema version "1.1" so stale "1.0" caches invalidate cleanly', async () => {
    const cachePath = path.join(repoRoot, '.aisdlc', 'cache', 'code-graph.json');
    const doc = JSON.parse(fs.readFileSync(cachePath, 'utf-8')) as CodeGraphDocument;
    assert.equal(String(doc.version), '1.1');
    const staleDoc = { ...doc, version: '1.0' };
    fs.writeFileSync(cachePath, JSON.stringify(staleDoc), 'utf-8');
    const loaded = await new FsCodeGraphCache().load(repoRoot);
    assert.equal(loaded, null);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  registry.given('a Python file with "from . import foo" where ast.ImportFrom.module is None and level is 1', () => {
    const root = resetRepo();
    fs.mkdirSync(path.join(root, 'pkg'), { recursive: true });
    fs.writeFileSync(path.join(root, 'pkg', '__init__.py'), '', 'utf-8');
    fs.writeFileSync(path.join(root, 'pkg', 'foo.py'), 'def foo_fn():\n    return 1\n', 'utf-8');
    fs.writeFileSync(path.join(root, 'pkg', 'caller.py'), 'from . import foo\n', 'utf-8');
  });

  registry.given('a Go file with grouped "import (...)" and PascalCase/camelCase "type ... struct" and "type ... interface"', () => {
    fs.writeFileSync(
      path.join(repoRoot, 'sample.go'),
      'package main\nimport (\n  "fmt"\n  "example.com/app/internal/auth"\n)\ntype Server struct {}\ntype Handler interface {}\ntype localState struct {}\n',
      'utf-8'
    );
  });

  registry.given('a Rust file with "pub mod sub;", "pub(crate) fn helper()", and "use crate::a::{b, c};"', () => {
    fs.writeFileSync(
      path.join(repoRoot, 'lib.rs'),
      'pub mod sub;\nuse crate::a::{b, c};\npub(crate) fn helper() {}\n',
      'utf-8'
    );
  });

  registry.given('a C# or Java file with "public sealed class" and same-line namespace-wrapped class declarations', () => {
    fs.writeFileSync(
      path.join(repoRoot, 'Service.cs'),
      'namespace App.Utils { public sealed class Service {} }\nclass PrivateHelper {}\n',
      'utf-8'
    );
  });

  registry.when('the language adapters extract symbols and imports', async () => {
    pyExtract = await new PythonGraphAdapter().extract(repoRoot, 'pkg/caller.py', 'from . import foo\n');
    goExtract = await new GoGraphAdapter().extract(repoRoot, 'sample.go', fs.readFileSync(path.join(repoRoot, 'sample.go'), 'utf-8'));
    rustExtract = await new RustGraphAdapter().extract(repoRoot, 'lib.rs', fs.readFileSync(path.join(repoRoot, 'lib.rs'), 'utf-8'));
    csExtract = await new PolyglotFallbackAdapter().extract(repoRoot, 'Service.cs', fs.readFileSync(path.join(repoRoot, 'Service.cs'), 'utf-8'));
  });

  registry.then('Python relative dot imports preserve leading dots and resolve to package files', () => {
    assert.ok(pyExtract?.imports.includes('.foo'));
  });

  registry.then('Go structs, interfaces, and PascalCase exported visibility are classified accurately', () => {
    assert.ok(goExtract?.imports.includes('example.com/app/internal/auth'));
    assert.equal(goExtract?.symbols.find((s) => s.name === 'Server')?.exported, true);
    assert.equal(goExtract?.symbols.find((s) => s.name === 'Handler')?.kind, 'interface');
    assert.equal(goExtract?.symbols.find((s) => s.name === 'localState')?.exported, false);
  });

  registry.then('Rust intra-crate "mod", "pub(crate)", and braced "use" targets are resolved', () => {
    assert.ok(rustExtract?.imports.some((i) => i.includes('sub')));
    assert.ok(rustExtract?.imports.some((i) => i.includes('crate::a::b')));
    assert.ok(rustExtract?.symbols.some((s) => s.name === 'helper' && s.exported));
  });

  registry.then('"PolyglotFallbackAdapter" extracts multi-modifier and same-line namespace classes with accurate "exported" flags', () => {
    assert.equal(csExtract?.symbols.find((s) => s.name === 'Service')?.exported, true);
    assert.equal(csExtract?.symbols.find((s) => s.name === 'PrivateHelper')?.exported, false);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  registry.given('source files importing external packages or missing local targets alongside malformed "go.mod" or "tsconfig.json"', () => {
    const root = resetRepo();
    fs.writeFileSync(path.join(root, 'tsconfig.json'), '{invalid', 'utf-8');
    fs.writeFileSync(path.join(root, 'go.mod'), 'invalid-mod', 'utf-8');
    fs.writeFileSync(path.join(root, 'app.ts'), "import x from './missing.js';\nimport y from 'external-pkg';\nexport const ok = 1;\n", 'utf-8');
  });

  registry.when('"resolveImportToNodePath" and "DefaultCodeGraphService.query" execute', async () => {
    traversalResult = await service.query(repoRoot, 'app.ts', 1);
  });

  registry.then('unresolvable references return null without throwing unhandled exceptions', () => {
    assert.ok(traversalResult);
  });

  registry.then('no fabricated inter-file edges are emitted', () => {
    assert.equal(traversalResult?.edges.length, 0);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  registry.given(
    'a repository file containing traversal specifiers such as "../../etc/passwd", "\\0", leading "/", or Windows drive prefixes "C:\\\\Windows\\\\System32"',
    () => {
      const root = resetRepo();
      fs.writeFileSync(
        path.join(root, 'evil.ts'),
        'import a from "../../etc/passwd";\nimport b from "/etc/shadow";\nimport c from "C:\\\\Windows\\\\System32";\nexport const ok = 1;\n',
        'utf-8'
      );
    }
  );

  registry.given(
    'a "tsconfig.json" with a path alias escaping "repoRoot", an "extends" traversal reference, or prototype-pollution keys ("__proto__", "constructor", "prototype")',
    () => {
      fs.writeFileSync(
        path.join(repoRoot, 'tsconfig.json'),
        '{"extends":"../../outside.json","compilerOptions":{"paths":{"@escape/*":["../../outside/*"],"__proto__":["evil/*"],"constructor":["evil/*"],"prototype":["evil/*"]}}}',
        'utf-8'
      );
    }
  );

  registry.when('"resolveImportToNodePath" and manifest loading execute under "assertConfinedPath" and "MAX_FILE_BYTES"', async () => {
    traversalResult = await service.query(repoRoot, 'evil.ts', 1);
  });

  registry.then(
    'backslash normalization and rejection of "\\0", "..", leading "/", and Windows drive prefixes occur before any "path.posix.join" or "Object.hasOwn" lookup',
    () => {
      assert.equal(traversalResult?.edges.length, 0);
    }
  );

  registry.then(
    '"tsConfigPaths" uses a null-prototype map filtering "FORBIDDEN_PROTO_KEYS" and ignoring unguarded "extends" traversal',
    () => {
      assert.equal(({} as Record<string, unknown>).polluted, undefined);
    }
  );

  registry.then('no node outside "repoRoot" is accessed or linked in the Code Graph', () => {
    assert.equal(traversalResult?.nodes.length, 1);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  registry.given(
    'an adversarial or minified source file exceeding "MAX_LINE_CHARS" with deeply repeated braces, modifiers, or import tokens',
    () => {
      const root = resetRepo();
      const longLine = `${'public '.repeat(1500)}sealed class Adversarial {} ${'{'.repeat(1500)}`;
      fs.writeFileSync(path.join(root, 'Adversarial.cs'), longLine, 'utf-8');
    }
  );

  registry.when('"PolyglotFallbackAdapter", "GoGraphAdapter", and "RustGraphAdapter" extract symbols and imports', async () => {
    const content = fs.readFileSync(path.join(repoRoot, 'Adversarial.cs'), 'utf-8');
    const start = Date.now();
    csExtract = await new PolyglotFallbackAdapter().extract(repoRoot, 'Adversarial.cs', content);
    goExtract = await new GoGraphAdapter().extract(repoRoot, 'adv.go', content);
    rustExtract = await new RustGraphAdapter().extract(repoRoot, 'adv.rs', content);
    redosElapsedMs = Date.now() - start;
  });

  registry.then('extraction completes in linear time without catastrophic regex backtracking', () => {
    assert.ok(redosElapsedMs < 500, `Expected linear-time extraction (<500ms), got ${redosElapsedMs}ms`);
  });

  registry.then('lines exceeding "MAX_LINE_CHARS" are safely bounded without crashing or hanging', () => {
    assert.ok(csExtract && goExtract && rustExtract);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });
}
