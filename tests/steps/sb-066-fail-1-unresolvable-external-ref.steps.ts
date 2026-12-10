import assert from 'node:assert/strict';
import { BddStepRegistry } from '../../packages/core/src/index.js';
import { resolveImportToNodePath } from '../../packages/core/src/code-graph/code-graph-service.js';

export function registerSteps(registry: BddStepRegistry): void {
  let nodeSet = new Set<string>();
  let externalResolved: string | null = 'not-null';
  let missingResolved: string | null = 'not-null';

  registry.given('a source file importing an external third-party package or missing intra-repo module', () => {
    nodeSet = new Set(['src/index.ts', 'src/utils.ts', 'internal/auth/auth.go']);
  });

  registry.when('resolveImportToNodePath evaluates the directive', () => {
    externalResolved = resolveImportToNodePath('src/index.ts', 'lodash', nodeSet, {
      repoRoot: process.cwd(),
      tsPathAliases: [],
      goModuleName: null,
    });
    missingResolved = resolveImportToNodePath('src/index.ts', './does-not-exist', nodeSet, {
      repoRoot: process.cwd(),
      tsPathAliases: [],
      goModuleName: null,
    });
  });

  registry.then('resolveImportToNodePath returns null and no false inter-file edge is added to unrelated repository files', () => {
    assert.equal(externalResolved, null);
    assert.equal(missingResolved, null);
  });
}
