/**
 * Cites: SB-089-NOMINAL-PR-LIFECYCLE-SYNC, FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001, UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
 * Tag: @SB-089-NOMINAL-PR-LIFECYCLE-SYNC @automated @regression
 */
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import {
  BddStepRegistry,
  PR_LIFECYCLE_START_TAG,
  PR_LIFECYCLE_END_TAG,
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
  let firstResult: PrLifecycleSyncResult | null = null;
  let afterFirstContent = '';

  registry.given(
    'an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase',
    () => {
      cleanupChg089Workspace(ws?.tmpDir);
      ws = createChg089Workspace('sb-089-nominal-', { withMarkers: true });
    }
  );

  registry.given(
    'a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers',
    () => {
      assert.ok(ws);
      const content = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
      assert.ok(content.includes(PR_LIFECYCLE_START_TAG));
      assert.ok(content.includes(PR_LIFECYCLE_END_TAG));
      assert.ok(content.includes(HUMAN_PREFIX));
      assert.ok(content.includes(HUMAN_SUFFIX));
    }
  );

  registry.when('aisdlc pr sync updates the PR body from on-disk SDD state', () => {
    assert.ok(ws);
    const state = resolveActivePrLifecycleState(ws.tmpDir, {
      branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
      phase: 'step-4',
    });
    firstResult = syncPrLifecycleFile(ws.tmpDir, ws.prBodyRelPath, state);
    afterFirstContent = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
  });

  registry.then('the command exits with status 0 and transitions to PR-LIFECYCLE-SYNCED', () => {
    assert.ok(firstResult);
    assert.equal(firstResult.lifecycleState, 'PR-LIFECYCLE-SYNCED');
  });

  registry.given(
    'the marker-bounded block reflects the current phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE / Cloud Agent Resumption Block commands',
    () => {
      assert.ok(firstResult);
      const md = firstResult.markdown;
      assert.ok(md.includes(PR_LIFECYCLE_START_TAG));
      assert.ok(md.includes(PR_LIFECYCLE_END_TAG));
      assert.ok(md.includes('CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'));
      assert.ok(md.includes('HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'));
      assert.ok(md.includes('UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE'));
      assert.ok(md.includes('minor'));
      assert.ok(md.includes('feat/CHG-089-pr-lifecycle-handoff-template'));
      assert.ok(md.includes('TSK-089-02'));
      assert.ok(
        md.includes(
          'git fetch origin && git checkout feat/CHG-089-pr-lifecycle-handoff-template && git pull --ff-only origin feat/CHG-089-pr-lifecycle-handoff-template'
        )
      );
      assert.ok(md.includes('npx aisdlc context pack TSK-089-02'));
    }
  );

  registry.given(
    'all human-edited content and existing mandatory PR governance sections outside the markers remain byte-for-byte preserved',
    () => {
      assert.ok(afterFirstContent.startsWith(HUMAN_PREFIX));
      assert.ok(afterFirstContent.endsWith(HUMAN_SUFFIX));
      assert.ok(!afterFirstContent.includes('Stale lifecycle block'));
    }
  );

  registry.given(
    're-running aisdlc pr sync with unchanged SDD state produces byte-identical output',
    () => {
      assert.ok(ws);
      const state = resolveActivePrLifecycleState(ws.tmpDir, {
        branch: 'feat/CHG-089-pr-lifecycle-handoff-template',
        phase: 'step-4',
      });
      const second = syncPrLifecycleFile(ws.tmpDir, ws.prBodyRelPath, state);
      const afterSecondContent = fs.readFileSync(ws.prBodyAbsPath, 'utf-8');
      assert.equal(second.lifecycleState, 'PR-LIFECYCLE-SYNCED');
      assert.equal(second.changed, false);
      assert.equal(afterSecondContent, afterFirstContent);
      cleanupChg089Workspace(ws.tmpDir);
      ws = null;
    }
  );
}
