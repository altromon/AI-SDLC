import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  BddStepRegistry,
  DefaultCodeGraphService,
  DefaultTaskContextPacker,
} from '../../packages/core/src/index.js';

export function registerSteps(registry: BddStepRegistry): void {
  let repoRoot = '';
  let outsideDir = '';
  let service = new DefaultCodeGraphService();
  let packer = new DefaultTaskContextPacker(service);
  let outOfRootError = '';
  let unknownTaskError = '';

  const cleanup = () => {
    if (repoRoot && fs.existsSync(repoRoot)) {
      fs.rmSync(repoRoot, { recursive: true, force: true });
      repoRoot = '';
    }
    if (outsideDir && fs.existsSync(outsideDir)) {
      fs.rmSync(outsideDir, { recursive: true, force: true });
      outsideDir = '';
    }
  };

  registry.given('an unknown TSK-* identifier or a target path outside repoRoot', () => {
    cleanup();
    repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-065-f1-root-'));
    outsideDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-065-f1-ext-'));
    fs.writeFileSync(path.join(outsideDir, 'secret.ts'), 'export const SECRET = "DO_NOT_LEAK";\n', 'utf-8');
    fs.mkdirSync(path.join(repoRoot, 'specs', 'product'), { recursive: true });
    fs.writeFileSync(
      path.join(repoRoot, 'specs', 'product', 'fr-unrelated.md'),
      '---\nid: FR-999-UNRELATED\ntitle: Unrelated\n---\nUnrelated.\n',
      'utf-8'
    );
    service = new DefaultCodeGraphService();
    packer = new DefaultTaskContextPacker(service);
  });

  registry.when('get_task_context or query_code_graph is invoked', async () => {
    try {
      await service.query(repoRoot, path.join(outsideDir, 'secret.ts'), 1);
    } catch (err) {
      outOfRootError = err instanceof Error ? err.message : String(err);
    }
    try {
      await packer.pack(repoRoot, 'TSK-999-DOES-NOT-EXIST', 1);
    } catch (err) {
      unknownTaskError = err instanceof Error ? err.message : String(err);
    }
  });

  registry.then(
    'the engine rejects out-of-root paths or reports the missing TSK-* / unresolved cited artifacts explicitly',
    () => {
      assert.ok(outOfRootError.length > 0);
      assert.ok(unknownTaskError.includes('TSK-999-DOES-NOT-EXIST'));
    }
  );

  registry.then('no unrelated specifications or out-of-root file contents are exposed', () => {
    try {
      assert.equal(outOfRootError.includes('DO_NOT_LEAK'), false);
      assert.equal(unknownTaskError.includes('FR-999-UNRELATED'), false);
    } finally {
      cleanup();
    }
  });
}
