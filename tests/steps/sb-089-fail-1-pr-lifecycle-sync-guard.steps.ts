/**
 * Cites: SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD, FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
 * Tag: @SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD @automated @regression @security
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import {
  BddStepRegistry,
  PrLifecycleValidationError,
  resolveActivePrLifecycleState,
  syncPrLifecycleFile,
} from '../../packages/core/src/index.js';
import {
  cleanupChg089Workspace,
  createChg089Workspace,
  type Chg089Workspace,
} from './chg-089-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  const workspaces: Chg089Workspace[] = [];
  const snapshots = new Map<string, string>();
  const caughtErrors: PrLifecycleValidationError[] = [];

  registry.given(
    'an aisdlc pr sync invocation targeting a file outside the workspace root, referencing a missing SDD change, or operating on a PR body with unpaired, inverted, or duplicated AI-SDLC-LIFECYCLE markers',
    () => {
      caughtErrors.length = 0;
      snapshots.clear();
      for (const w of workspaces.splice(0)) cleanupChg089Workspace(w.tmpDir);

      const wsTraversal = createChg089Workspace('sb-089-fail-trav-', { withMarkers: true });
      const wsMissing = createChg089Workspace('sb-089-fail-miss-', { missingSddState: true });
      const wsUnpaired = createChg089Workspace('sb-089-fail-unp-', { malformedMarkers: 'unpaired' });
      const wsInverted = createChg089Workspace('sb-089-fail-inv-', { malformedMarkers: 'inverted' });
      const wsDuplicated = createChg089Workspace('sb-089-fail-dup-', { malformedMarkers: 'duplicated' });

      workspaces.push(wsTraversal, wsMissing, wsUnpaired, wsInverted, wsDuplicated);
      for (const w of workspaces) {
        snapshots.set(w.prBodyAbsPath, fs.readFileSync(w.prBodyAbsPath, 'utf-8'));
      }
    }
  );

  registry.when('aisdlc pr sync validates the inputs and target marker boundaries', () => {
    const [wsTraversal, wsMissing, wsUnpaired, wsInverted, wsDuplicated] = workspaces;
    assert.ok(wsTraversal && wsMissing && wsUnpaired && wsInverted && wsDuplicated);

    const capture = (fn: () => void): void => {
      try {
        fn();
        assert.fail('Expected PrLifecycleValidationError');
      } catch (err) {
        assert.ok(err instanceof PrLifecycleValidationError);
        caughtErrors.push(err);
      }
    };

    const validState = resolveActivePrLifecycleState(wsTraversal.tmpDir, {
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
    });

    capture(() => syncPrLifecycleFile(wsTraversal.tmpDir, '../../outside-pr-body.md', validState));
    capture(() =>
      resolveActivePrLifecycleState(wsMissing.tmpDir, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      })
    );
    capture(() => syncPrLifecycleFile(wsUnpaired.tmpDir, wsUnpaired.prBodyRelPath, validState));
    capture(() => syncPrLifecycleFile(wsInverted.tmpDir, wsInverted.prBodyRelPath, validState));
    capture(() => syncPrLifecycleFile(wsDuplicated.tmpDir, wsDuplicated.prBodyRelPath, validState));
  });

  registry.then('the command transitions to PR-LIFECYCLE-BLOCKED and exits with a non-zero exit code', () => {
    assert.equal(caughtErrors.length, 5);
    for (const err of caughtErrors) {
      assert.equal(err.lifecycleState, 'PR-LIFECYCLE-BLOCKED');
    }
  });

  registry.given(
    'a deterministic diagnostic explains the exact guardrail violation (path traversal, missing SDD state, or malformed markers)',
    () => {
      assert.equal(caughtErrors[0]?.code, 'PATH_TRAVERSAL');
      assert.equal(caughtErrors[1]?.code, 'MISSING_SDD_STATE');
      assert.equal(caughtErrors[2]?.code, 'MALFORMED_MARKERS');
      assert.equal(caughtErrors[3]?.code, 'MALFORMED_MARKERS');
      assert.equal(caughtErrors[4]?.code, 'MALFORMED_MARKERS');
    }
  );

  registry.given('no target file is modified or truncated on disk', () => {
    for (const [filePath, before] of snapshots.entries()) {
      assert.equal(fs.readFileSync(filePath, 'utf-8'), before);
    }
    for (const w of workspaces.splice(0)) cleanupChg089Workspace(w.tmpDir);
  });
}
