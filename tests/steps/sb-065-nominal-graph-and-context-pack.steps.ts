import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  DefaultCodeGraphService,
  DefaultTaskContextPacker,
  type CodeGraphQueryResult,
  type TaskContextPayload,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let service = new DefaultCodeGraphService();
  let packer = new DefaultTaskContextPacker(service);
  let graphRes: CodeGraphQueryResult | null = null;
  let taskPayload: TaskContextPayload | null = null;

  const cleanup = () => {
    if (repoRoot && fs.existsSync(repoRoot)) {
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
  };

  registry.given(
    'an initialized AI-SDLC repository with source files and a valid TSK-* citing FR-*, CMP-*, ADR-*, SEC-REQ-*, or PRIV-REQ-*',
    () => {
      cleanup();
      repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-065-nom-'));
      fs.mkdirSync(path.join(repoRoot, 'specs', 'changes', 'active', 'chg-065'), { recursive: true });
      fs.mkdirSync(path.join(repoRoot, 'specs', 'product'), { recursive: true });
      fs.mkdirSync(path.join(repoRoot, 'specs', 'architecture'), { recursive: true });
      fs.mkdirSync(path.join(repoRoot, 'src'), { recursive: true });
      fs.writeFileSync(
        path.join(repoRoot, 'specs', 'changes', 'active', 'chg-065', 'tasks.md'),
        `---
tasks:
  - id: TSK-065-001
    implements-components: [CMP-065]
    satisfies-requirements: [FR-065-CODE-GRAPH-REPO-MAP-001]
---

### \`TSK-065-001\`
- **files-touched**:
  - \`src/entry.ts\`
`,
        'utf-8'
      );
      fs.writeFileSync(
        path.join(repoRoot, 'specs', 'product', 'fr-065.md'),
        '---\nid: FR-065-CODE-GRAPH-REPO-MAP-001\ntype: fr\ntitle: Repo Map\nstatus: approved\n---\nGraph summary.\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(repoRoot, 'specs', 'architecture', 'CMP-065.md'),
        '---\nid: CMP-065\ntype: component\ntitle: Graph Component\nstatus: approved\n---\nCMP summary.\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(repoRoot, 'src', 'dep.ts'),
        'export function helperFn(): string { return "ok"; }\n',
        'utf-8'
      );
      fs.writeFileSync(
        path.join(repoRoot, 'src', 'entry.ts'),
        "import { helperFn } from './dep.js';\nexport function runEntry(): string { const SECRET_BODY_TOKEN = 'HIDDEN'; return helperFn(); }\n",
        'utf-8'
      );
      service = new DefaultCodeGraphService();
      packer = new DefaultTaskContextPacker(service);
    }
  );

  registry.when('query_code_graph or get_task_context is invoked with a bounded depth', async () => {
    await service.indexRepository(repoRoot);
    graphRes = await service.query(repoRoot, 'src/entry.ts', 1);
    taskPayload = await packer.pack(repoRoot, 'TSK-065-001', 1);
  });

  registry.then(
    'unchanged files reuse .aisdlc/cache/code-graph.json and modified files use native toolchains with polyglot-scanner fallback',
    async () => {
      assert.ok(fs.existsSync(path.join(repoRoot, '.aisdlc', 'cache', 'code-graph.json')));
      const reindex = await service.indexRepository(repoRoot);
      assert.ok(Object.keys(reindex.nodes).length >= 2);
    }
  );

  registry.then(
    'the single response returns concise cited spec summaries and k-hop symbol signatures and edges without full file bodies',
    () => {
      try {
        assert.ok(graphRes && taskPayload);
        assert.ok(taskPayload.specs.some((s) => s.id === 'FR-065-CODE-GRAPH-REPO-MAP-001'));
        assert.ok(taskPayload.specs.some((s) => s.id === 'CMP-065'));
        assert.ok(graphRes.edges.some((e) => e.to.includes('src/dep.ts')));
        assert.equal(JSON.stringify(taskPayload).includes('SECRET_BODY_TOKEN'), false);
      } finally {
        cleanup();
      }
    }
  );
}
