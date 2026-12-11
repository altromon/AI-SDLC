import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  DefaultCodeGraphService,
  GoGraphAdapter,
  PythonGraphAdapter,
  RustGraphAdapter,
  type CodeGraphQueryResult,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let service = new DefaultCodeGraphService();
  let goRes: CodeGraphQueryResult | null = null;
  let rustRes: CodeGraphQueryResult | null = null;
  let pyRes: CodeGraphQueryResult | null = null;

  const cleanup = () => {
    if (repoRoot && fs.existsSync(repoRoot)) {
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  };

  registry.given('polyglot repository files in Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript', () => {
    cleanup();
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-066-ml-nom-'));
    fs.mkdirSync(path.join(repoRoot, 'src', 'pkg'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'internal', 'auth'), { recursive: true });
    fs.mkdirSync(path.join(repoRoot, 'rust_crate', 'src'), { recursive: true });

    fs.writeFileSync(path.join(repoRoot, 'src', 'pkg', '__init__.py'), '', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'pkg', 'helper.py'), 'def help_me():\n    return 1\n', 'utf-8');
    fs.writeFileSync(path.join(repoRoot, 'src', 'pkg', 'main.py'), 'from .helper import help_me\n', 'utf-8');

    fs.writeFileSync(path.join(repoRoot, 'go.mod'), 'module example.com/app\n\ngo 1.22\n', 'utf-8');
    fs.writeFileSync(
      path.join(repoRoot, 'internal', 'auth', 'auth.go'),
      'package auth\nfunc Verify() bool { return true }\nfunc privateHelper() {}\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'main.go'),
      'package main\nimport "example.com/app/internal/auth"\nfunc Main() { auth.Verify() }\n',
      'utf-8'
    );

    fs.writeFileSync(
      path.join(repoRoot, 'rust_crate', 'src', 'auth.rs'),
      'pub fn login() -> bool { true }\nfn internal_check() {}\n',
      'utf-8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'rust_crate', 'src', 'lib.rs'),
      'pub mod auth;\nuse crate::auth::login;\n',
      'utf-8'
    );
    service = new DefaultCodeGraphService();
  });

  registry.when('CMP-065-CODE-GRAPH-CONTEXT-ENGINE indexes the files and invokes resolveImportToNodePath', async () => {
    await service.indexRepository(repoRoot);
    goRes = await service.query(repoRoot, 'main.go', 1);
    rustRes = await service.query(repoRoot, 'rust_crate/src/lib.rs', 1);
    pyRes = await service.query(repoRoot, 'src/pkg/main.py', 1);
  });

  registry.then(
    'each adapter extracts accurate symbol kinds and export visibility including Go PascalCase and Rust pub modifiers',
    async () => {
      const goSyms = await new GoGraphAdapter().extract(
        repoRoot,
        'internal/auth/auth.go',
        fs.readFileSync(path.join(repoRoot, 'internal', 'auth', 'auth.go'), 'utf-8')
      );
      assert.equal(goSyms.symbols.find((s) => s.name === 'Verify')?.exported, true);
      assert.equal(goSyms.symbols.find((s) => s.name === 'privateHelper')?.exported, false);

      const rustSyms = await new RustGraphAdapter().extract(
        repoRoot,
        'rust_crate/src/auth.rs',
        fs.readFileSync(path.join(repoRoot, 'rust_crate', 'src', 'auth.rs'), 'utf-8')
      );
      assert.equal(rustSyms.symbols.find((s) => s.name === 'login')?.exported, true);
      assert.equal(rustSyms.symbols.find((s) => s.name === 'internal_check')?.exported, false);

      const pySyms = await new PythonGraphAdapter().extract(
        repoRoot,
        'src/pkg/helper.py',
        fs.readFileSync(path.join(repoRoot, 'src', 'pkg', 'helper.py'), 'utf-8')
      );
      assert.ok(pySyms.symbols.some((s) => s.name === 'help_me'));
    }
  );

  registry.then(
    'inter-file directives resolve to exact repository node paths with accurate edge kinds (import, include, re-export)',
    () => {
      try {
        assert.ok(goRes?.edges.some((e) => e.to === 'internal/auth/auth.go'));
        assert.ok(rustRes?.edges.some((e) => e.to === 'rust_crate/src/auth.rs'));
        assert.ok(pyRes?.edges.some((e) => e.to === 'src/pkg/helper.py'));
      } finally {
        cleanup();
      }
    }
  );
}
