/**
 * Cites: SPEC-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE, FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, SB-089-NOMINAL-PR-LIFECYCLE-SYNC, SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD
 * Tag: @CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  BddStepRegistry,
  PR_LIFECYCLE_START_TAG,
  PR_LIFECYCLE_END_TAG,
  PrLifecycleValidationError,
  resolveActivePrLifecycleState,
  syncPrLifecycleFile,
  type PrLifecycleSyncResult,
} from '../../packages/core/src/index.js';
import {
  HUMAN_PREFIX,
  HUMAN_SUFFIX,
  cleanupChg089Workspace,
  createChg089Workspace,
  type Chg089Workspace,
} from './chg-089-helpers.js';

export function registerSteps(registry: BddStepRegistry): void {
  let ws: Chg089Workspace | null = null;
  let lastResult: PrLifecycleSyncResult | null = null;
  let lastError: PrLifecycleValidationError | null = null;
  let beforeSnapshot = '';
  let afterFirstContent = '';
  let activeViolation = '';
  let unsafeTargetPath = '';

  const resetWs = (newWs: Chg089Workspace): void => {
    cleanupChg089Workspace(ws?.tmpDir);
    ws = newWs;
    lastResult = null;
    lastError = null;
    beforeSnapshot = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
  };

  registry.given(
    'an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase',
    () => {
      resetWs(createChg089Workspace('spec-089-nom-', { withMarkers: true }));
    }
  );

  registry.given(
    'a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers',
    () => {
      assert.ok(ws);
      const body = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
      assert.ok(body.includes(PR_LIFECYCLE_START_TAG));
      assert.ok(body.includes(PR_LIFECYCLE_END_TAG));
    }
  );

  registry.when('"aisdlc pr sync" updates the PR body from on-disk SDD state', () => {
    assert.ok(ws);
    const state = resolveActivePrLifecycleState(ws.tmpDir, {
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      phase: 'step-4',
    });
    lastResult = syncPrLifecycleFile(ws.tmpDir, ws.prBodyRelPath, state);
    afterFirstContent = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
  });

  registry.then('the command exits with status 0 and transitions to "PR-LIFECYCLE-SYNCED"', () => {
    assert.ok(lastResult);
    assert.equal(lastResult.lifecycleState, 'PR-LIFECYCLE-SYNCED');
  });

  registry.given(
    'the marker-bounded block reflects the phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE resumption commands',
    () => {
      assert.ok(lastResult);
      const md = lastResult.markdown;
      assert.ok(md.includes('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'));
      assert.ok(md.includes('HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'));
      assert.ok(md.includes('UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'));
      assert.ok(md.includes('TSK-089-02'));
      assert.ok(md.includes('git fetch origin && git checkout'));
    }
  );

  registry.given(
    'all human-edited content and mandatory PR governance sections outside the markers remain byte-for-byte preserved',
    () => {
      assert.ok(afterFirstContent.startsWith(HUMAN_PREFIX));
      assert.ok(afterFirstContent.endsWith(HUMAN_SUFFIX));
    }
  );

  registry.given(
    're-running "aisdlc pr sync" with unchanged SDD state produces byte-identical output',
    () => {
      assert.ok(ws);
      const state = resolveActivePrLifecycleState(ws.tmpDir, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
        phase: 'step-4',
      });
      const second = syncPrLifecycleFile(ws.tmpDir, ws.prBodyRelPath, state);
      assert.equal(second.changed, false);
      assert.equal(fs.readFileSync(ws.prBodyAbsPath, 'utf-8'), afterFirstContent);
      cleanupChg089Workspace(ws.tmpDir);
      ws = null;
    }
  );

  registry.given(
    'an active SDD change whose metadata contains raw HTML comment delimiters "<!--" or "-->"',
    () => {
      resetWs(
        createChg089Workspace('spec-089-bound-', {
          withMarkers: false,
          rawHtmlCommentInMetadata: true,
        })
      );
    }
  );

  registry.given('a PR body file inside the workspace root with no AI-SDLC-LIFECYCLE markers yet', () => {
    assert.ok(ws);
    const body = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
    assert.ok(!body.includes(PR_LIFECYCLE_START_TAG));
    assert.ok(!body.includes(PR_LIFECYCLE_END_TAG));
  });

  registry.when('"aisdlc pr sync" updates the PR body file', () => {
    assert.ok(ws);
    const state = resolveActivePrLifecycleState(ws.tmpDir, {
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      nextRole: 'agent-dev <!-- raw -->',
    });
    lastResult = syncPrLifecycleFile(ws.tmpDir, ws.prBodyRelPath, state);
    afterFirstContent = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
  });

  registry.then(
    'the lifecycle block is inserted with a single well-ordered AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END pair',
    () => {
      assert.equal(afterFirstContent.split(PR_LIFECYCLE_START_TAG).length - 1, 1);
      assert.equal(afterFirstContent.split(PR_LIFECYCLE_END_TAG).length - 1, 1);
      assert.ok(
        afterFirstContent.indexOf(PR_LIFECYCLE_START_TAG) <
          afterFirstContent.indexOf(PR_LIFECYCLE_END_TAG)
      );
    }
  );

  registry.given('dynamic metadata fields inside the block contain no unescaped HTML comment delimiters', () => {
    assert.ok(lastResult);
    const inner = lastResult.markdown
      .replace(PR_LIFECYCLE_START_TAG, '')
      .replace(PR_LIFECYCLE_END_TAG, '');
    assert.ok(!inner.includes('<!--'));
    assert.ok(!inner.includes('-->'));
  });

  registry.given('all pre-existing PR body sections remain intact', () => {
    assert.ok(afterFirstContent.includes(HUMAN_PREFIX.trim()));
    assert.ok(afterFirstContent.includes(HUMAN_SUFFIX.trim()));
    cleanupChg089Workspace(ws?.tmpDir);
    ws = null;
  });

  registry.given(/^an "aisdlc pr sync" invocation triggering "([^"]+)"$/, ([violation]: string[]) => {
    activeViolation = violation;
    if (violation === 'missing SDD state') {
      resetWs(createChg089Workspace('spec-089-inv-miss-', { missingSddState: true }));
    } else if (violation === 'unpaired markers') {
      resetWs(createChg089Workspace('spec-089-inv-unp-', { malformedMarkers: 'unpaired' }));
    } else if (violation === 'inverted markers') {
      resetWs(createChg089Workspace('spec-089-inv-inv-', { malformedMarkers: 'inverted' }));
    } else if (violation === 'duplicated markers') {
      resetWs(createChg089Workspace('spec-089-inv-dup-', { malformedMarkers: 'duplicated' }));
    } else {
      resetWs(createChg089Workspace('spec-089-inv-trav-', { withMarkers: true }));
    }
  });

  registry.when('"aisdlc pr sync" validates the inputs, SDD state, and target marker boundaries', () => {
    assert.ok(ws);
    try {
      const state = resolveActivePrLifecycleState(ws.tmpDir, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      });
      const target =
        activeViolation === 'path traversal' ? '../../outside-pr-body.md' : ws.prBodyRelPath;
      syncPrLifecycleFile(ws.tmpDir, target, state);
      assert.fail(`Expected PrLifecycleValidationError for ${activeViolation}`);
    } catch (err) {
      assert.ok(err instanceof PrLifecycleValidationError);
      lastError = err;
    }
  });

  registry.then('the command transitions to "PR-LIFECYCLE-BLOCKED" and exits with a non-zero exit code', () => {
    assert.ok(lastError);
    assert.equal(lastError.lifecycleState, 'PR-LIFECYCLE-BLOCKED');
  });

  registry.given(/^a deterministic diagnostic explains "([^"]+)"$/, ([violation]: string[]) => {
    assert.ok(lastError);
    if (violation === 'path traversal') assert.equal(lastError.code, 'PATH_TRAVERSAL');
    else if (violation === 'missing SDD state') assert.equal(lastError.code, 'MISSING_SDD_STATE');
    else assert.equal(lastError.code, 'MALFORMED_MARKERS');
  });

  registry.given('no target file is modified or truncated on disk', () => {
    assert.ok(ws);
    assert.equal(fs.readFileSync(ws.prBodyAbsPath, 'utf-8'), beforeSnapshot);
    cleanupChg089Workspace(ws.tmpDir);
    ws = null;
  });

  registry.given('a workspace with a confined repository root', () => {
    resetWs(createChg089Workspace('spec-089-sec-', { withMarkers: true }));
    assert.ok(ws);
    const gitHooksDir = path.join(ws.tmpDir, '.git', 'hooks');
    fs.mkdirSync(gitHooksDir, { recursive: true });
    fs.writeFileSync(path.join(gitHooksDir, 'pre-commit'), '#!/bin/sh\nexit 0\n', 'utf-8');
  });

  registry.when(
    /^"aisdlc pr sync" is invoked with "--update-file" targeting "([^"]+)"$/,
    ([unsafePath]: string[]) => {
      assert.ok(ws);
      unsafeTargetPath = unsafePath;
      const state = resolveActivePrLifecycleState(ws.tmpDir, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      });
      try {
        syncPrLifecycleFile(ws.tmpDir, unsafePath, state);
        assert.fail(`Expected PATH_TRAVERSAL for ${unsafePath}`);
      } catch (err) {
        assert.ok(err instanceof PrLifecycleValidationError);
        lastError = err;
      }
    }
  );

  registry.then(
    'path confinement rejects the target with "PR-LIFECYCLE-BLOCKED" and a non-zero exit code',
    () => {
      assert.ok(lastError);
      assert.equal(lastError.lifecycleState, 'PR-LIFECYCLE-BLOCKED');
      assert.equal(lastError.code, 'PATH_TRAVERSAL');
    }
  );

  registry.given('no file outside the workspace root or inside ".git/" is read or modified', () => {
    assert.ok(ws);
    if (unsafeTargetPath.includes('.git')) {
      const hookContent = fs.readFileSync(path.join(ws.tmpDir, '.git', 'hooks', 'pre-commit'), 'utf-8');
      assert.equal(hookContent, '#!/bin/sh\nexit 0\n');
    }
    cleanupChg089Workspace(ws.tmpDir);
    ws = null;
  });
}
