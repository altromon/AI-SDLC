// BDD STEP DEFINITIONS (tests/features/fr-066-multilang-graph-resolution-001.feature)
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  BddStepRegistry,
  type CodeGraphQueryResult,
  DefaultCodeGraphService,
  GoGraphAdapter,
  PolyglotFallbackAdapter,
  PythonGraphAdapter,
  RustGraphAdapter,
} from '@aisdlc/core';

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let service = new DefaultCodeGraphService();
  const queryResults = new Map<string, CodeGraphQueryResult>();
  let pyExtract: Awaited<ReturnType<PythonGraphAdapter['extract']>> | undefined;
  let goExtract: Awaited<ReturnType<GoGraphAdapter['extract']>> | undefined;
  let rustExtract: Awaited<ReturnType<RustGraphAdapter['extract']>> | undefined;
  let csExtract: Awaited<ReturnType<PolyglotFallbackAdapter['extract']>> | undefined;

  const resetRepo = (): string => {
    if (repoRoot && fs.existsSync(repoRoot)) {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-fr066-'));
    service = new DefaultCodeGraphService();
    queryResults.clear();
    return repoRoot;
  };

  registry.given(
    'a polyglot repository containing Python, Go (with go.mod), Rust, C/C++, Java, C#, and TypeScript (.mts/.cts and tsconfig.json paths) source files',
    () => {
      const root = resetRepo();
      fs.mkdirSync(path.join(root, 'src', 'pkg', 'sub'), { recursive: true });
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
      fs.writeFileSync(
        path.join(root, 'src', 'pkg', 'main.py'),
        'from .helper import help_me\ndef entry():\n    return help_me()\n',
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'go.mod'), 'module example.com/app\n\ngo 1.22\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'internal', 'auth', 'auth.go'),
        'package auth\ntype Server struct{}\nfunc Verify() bool { return true }\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'main.go'),
        'package main\nimport "example.com/app/internal/auth"\nfunc Main() { auth.Verify() }\n',
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'rust_crate', 'src', 'auth.rs'), 'pub fn login() -> bool { true }\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'rust_crate', 'src', 'lib.rs'),
        'pub mod auth;\nuse crate::auth::login;\npub fn start() -> bool { login() }\n',
        'utf-8'
      );
      fs.writeFileSync(path.join(root, 'cpp', 'local.h'), '#pragma once\nint add(int a, int b);\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'java', 'com', 'example', 'Helper.java'),
        'package com.example;\npublic class Helper { public static int one() { return 1; } }\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'java', 'com', 'example', 'Main.java'),
        'package com.example;\nimport com.example.Helper;\npublic class Main { public int run() { return Helper.one(); } }\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'csharp', 'Utils', 'Helper.cs'),
        'namespace App.Utils { public class Helper { public static int One() => 1; } }\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(root, 'csharp', 'Program.cs'),
        'using App.Utils;\npublic class Program { public int Run() => Helper.One(); }\n',
        'utf-8'
      );
    }
  );

  registry.given(
    'a TypeScript file containing an "export ... from" re-export and a C++ file containing a relative \'#include "local.h"\'',
    () => {
      fs.writeFileSync(
        path.join(repoRoot, 'src', 'barrel.ts'),
        "export { utilFn } from './util.mts';\n",
        'utf-8'
      );
      fs.writeFileSync(
        path.join(repoRoot, 'cpp', 'main.cpp'),
        '#include "local.h"\nint main() { return 0; }\n',
        'utf-8'
      );
    }
  );

  registry.when('the Code Graph engine indexes the repository and runs "resolveImportToNodePath"', async () => {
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
    for (const target of targets) {
      queryResults.set(target, await service.query(repoRoot, target, 1));
    }
  });

  registry.then('Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript imports resolve to their matching repository node paths', () => {
    assert.ok(queryResults.get('src/entry.cts')?.edges.some((e) => e.to === 'src/util.mts'));
    assert.ok(queryResults.get('src/pkg/main.py')?.edges.some((e) => e.to === 'src/pkg/helper.py'));
    assert.ok(queryResults.get('main.go')?.edges.some((e) => e.to === 'internal/auth/auth.go'));
    assert.ok(queryResults.get('rust_crate/src/lib.rs')?.edges.some((e) => e.to === 'rust_crate/src/auth.rs'));
    assert.ok(queryResults.get('cpp/main.cpp')?.edges.some((e) => e.to === 'cpp/local.h'));
    assert.ok(queryResults.get('java/com/example/Main.java')?.edges.some((e) => e.to === 'java/com/example/Helper.java'));
    assert.ok(queryResults.get('csharp/Program.cs')?.edges.some((e) => e.to === 'csharp/Utils/Helper.cs'));
  });

  registry.then('the C++ include edge is recorded with kind "include"', () => {
    const edge = queryResults.get('cpp/main.cpp')?.edges.find((e) => e.to === 'cpp/local.h');
    assert.equal(edge?.kind, 'include');
  });

  registry.then('the TypeScript re-export edge is recorded with kind "re-export"', () => {
    const edge = queryResults.get('src/barrel.ts')?.edges.find((e) => e.to === 'src/util.mts');
    assert.equal(edge?.kind, 're-export');
  });

  registry.then('standard module imports are recorded with kind "import"', () => {
    const edge = queryResults.get('src/entry.cts')?.edges.find((e) => e.to === 'src/util.mts');
    assert.equal(edge?.kind, 'import');
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  registry.given('a Python file with "from . import foo" where ast.ImportFrom.module is None and level is 1', () => {
    const root = resetRepo();
    fs.mkdirSync(path.join(root, 'pkg'), { recursive: true });
    fs.writeFileSync(path.join(root, 'pkg', '__init__.py'), '', 'utf-8');
    fs.writeFileSync(path.join(root, 'pkg', 'foo.py'), 'def bar():\n    return 1\n', 'utf-8');
    fs.writeFileSync(path.join(root, 'pkg', 'caller.py'), 'from . import foo\n', 'utf-8');
  });

  registry.given(
    'a Go file parsed in fallback mode with grouped "import (...)" and PascalCase/camelCase "type ... struct" and "type ... interface" declarations',
    () => {
      fs.writeFileSync(
        path.join(repoRoot, 'sample.go'),
        'package main\nimport (\n  "fmt"\n  "example.com/app/internal/auth"\n)\ntype Server struct {}\ntype Handler interface {}\ntype hiddenCfg struct {}\n',
        'utf-8'
      );
    }
  );

  registry.given('a Rust file with "pub mod sub;", "pub(crate) fn helper()", and "use crate::a::{b, c};"', () => {
    fs.writeFileSync(
      path.join(repoRoot, 'lib.rs'),
      'pub mod sub;\nuse crate::a::{b, c};\npub(crate) fn helper() {}\npub(super) enum State { Ok }\n',
      'utf-8'
    );
  });

  registry.given('a C# or Java file with "public sealed class" and same-line namespace-wrapped class declarations', () => {
    fs.writeFileSync(
      path.join(repoRoot, 'Service.cs'),
      'namespace App.Utils { public sealed class Service { } }\nclass InternalOnly {}\n',
      'utf-8'
    );
  });

  registry.when('the native and polyglot fallback adapters extract symbols and imports', async () => {
    pyExtract = await new PythonGraphAdapter().extract(repoRoot, 'pkg/caller.py', 'from . import foo\n');
    goExtract = await new GoGraphAdapter().extract(
      repoRoot,
      'sample.go',
      fs.readFileSync(path.join(repoRoot, 'sample.go'), 'utf-8')
    );
    rustExtract = await new RustGraphAdapter().extract(
      repoRoot,
      'lib.rs',
      fs.readFileSync(path.join(repoRoot, 'lib.rs'), 'utf-8')
    );
    csExtract = await new PolyglotFallbackAdapter().extract(
      repoRoot,
      'Service.cs',
      fs.readFileSync(path.join(repoRoot, 'Service.cs'), 'utf-8')
    );
  });

  registry.then('"PythonGraphAdapter" preserves the leading dot level and resolves "foo" relative to the importing package', () => {
    assert.ok(pyExtract?.imports.includes('.foo'));
  });

  registry.then('Go structs and interfaces are classified accurately with PascalCase export visibility', () => {
    assert.ok(goExtract?.imports.includes('example.com/app/internal/auth'));
    const server = goExtract?.symbols.find((s) => s.name === 'Server');
    const handler = goExtract?.symbols.find((s) => s.name === 'Handler');
    const hidden = goExtract?.symbols.find((s) => s.name === 'hiddenCfg');
    assert.equal(server?.exported, true);
    assert.equal(handler?.kind, 'interface');
    assert.equal(hidden?.exported, false);
  });

  registry.then('Rust intra-crate "mod", "pub(crate)", and braced "use crate::a::{b, c}" references are extracted', () => {
    assert.ok(rustExtract?.imports.some((i) => i.includes('sub')));
    assert.ok(rustExtract?.imports.some((i) => i.includes('crate::a::b')));
    assert.ok(rustExtract?.symbols.some((s) => s.name === 'helper' && s.exported));
  });

  registry.then('"PolyglotFallbackAdapter" extracts multi-modifier and same-line namespace-wrapped classes with accurate exported visibility', () => {
    const svc = csExtract?.symbols.find((s) => s.name === 'Service');
    const internal = csExtract?.symbols.find((s) => s.name === 'InternalOnly');
    assert.equal(svc?.exported, true);
    assert.equal(internal?.exported, false);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });

  registry.given(
    'source files referencing non-existent local modules, external third-party packages, or missing/malformed "go.mod" and "tsconfig.json" files',
    () => {
      const root = resetRepo();
      fs.writeFileSync(path.join(root, 'tsconfig.json'), '{broken-json', 'utf-8');
      fs.writeFileSync(path.join(root, 'go.mod'), 'not a valid go mod\n', 'utf-8');
      fs.writeFileSync(
        path.join(root, 'index.ts'),
        "import { missing } from './does-not-exist.js';\nimport chalk from 'chalk';\nexport const x = 1;\n",
        'utf-8'
      );
    }
  );

  registry.when('the Code Graph engine indexes the files and invokes "resolveImportToNodePath"', async () => {
    queryResults.set('index.ts', await service.query(repoRoot, 'index.ts', 1));
  });

  registry.then('unresolvable references return null without throwing unhandled exceptions', () => {
    assert.ok(queryResults.get('index.ts'));
  });

  registry.then('no false inter-file edges are created in the Code Graph', () => {
    assert.equal(queryResults.get('index.ts')?.edges.length, 0);
    fs.rmSync(repoRoot, { recursive: true, force: true });
  });
}
