import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export interface Chg089Workspace {
  tmpDir: string;
  prBodyRelPath: string;
  prBodyAbsPath: string;
  changeDir: string;
}

export interface Chg089WorkspaceOptions {
  withMarkers?: boolean;
  malformedMarkers?: 'unpaired' | 'inverted' | 'duplicated';
  missingSddState?: boolean;
  rawHtmlCommentInMetadata?: boolean;
}

export const HUMAN_PREFIX = '## 1. SDD Identification & Traceability\n\nHuman-edited governance summary.\n\n';
export const HUMAN_SUFFIX =
  '\n\n## 2. Plan Execution Matrix (X vs O)\n- [X] TSK-089-01\n\n## 8. Final Reviewer Sign-off\nApproved by Tech Lead.\n';

export function createChg089Workspace(
  prefix: string,
  opts: Chg089WorkspaceOptions = {}
): Chg089Workspace {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  const changeDir = 'chg-089-pr-lifecycle-handoff-template';
  const prBodyRelPath = 'PR_BODY.md';
  const prBodyAbsPath = path.join(tmpDir, prBodyRelPath);

  if (!opts.missingSddState) {
    const absChangeDir = path.join(tmpDir, 'specs', 'changes', 'active', changeDir);
    fs.mkdirSync(absChangeDir, { recursive: true });

    const handoffTitle = opts.rawHtmlCommentInMetadata
      ? 'Living PR Tracker <!-- injected -->'
      : 'Living PR Lifecycle Tracker';

    fs.writeFileSync(
      path.join(absChangeDir, 'handoff.yaml'),
      [
        'id: HOF-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        'type: handoff',
        `title: "${handoffTitle}"`,
        'changeId: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        'version: 1.0.0',
        'subgraph:',
        '  useCases:',
        '    - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        '  tasks:',
        '    - TSK-089-01',
        '    - TSK-089-02',
        '',
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      path.join(absChangeDir, 'spec.md'),
      [
        '---',
        'id: SPEC-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        'type: delivery-spec',
        'change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        'profile: minor',
        '---',
        '# Delivery Spec',
        '',
      ].join('\n'),
      'utf-8'
    );

    fs.writeFileSync(
      path.join(absChangeDir, 'tasks.md'),
      [
        '---',
        'id: TSK-PLAN-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        'type: task-plan',
        'change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE',
        'tasks:',
        '  - id: TSK-089-01',
        '    title: Core lifecycle reporter',
        '    status: COMPLETED',
        '  - id: TSK-089-02',
        '    title: CLI pr sync command',
        '    status: IN_PROGRESS',
        '---',
        '# Task Plan',
        '',
      ].join('\n'),
      'utf-8'
    );
  }

  let body = `${HUMAN_PREFIX}${HUMAN_SUFFIX.trimStart()}`;
  if (opts.malformedMarkers === 'unpaired') {
    body = `${HUMAN_PREFIX}<!-- AI-SDLC-LIFECYCLE-START -->\nUnclosed block\n${HUMAN_SUFFIX}`;
  } else if (opts.malformedMarkers === 'inverted') {
    body = `${HUMAN_PREFIX}<!-- AI-SDLC-LIFECYCLE-END -->\nInverted\n<!-- AI-SDLC-LIFECYCLE-START -->${HUMAN_SUFFIX}`;
  } else if (opts.malformedMarkers === 'duplicated') {
    body = `${HUMAN_PREFIX}<!-- AI-SDLC-LIFECYCLE-START -->\nA\n<!-- AI-SDLC-LIFECYCLE-END -->\n<!-- AI-SDLC-LIFECYCLE-START -->\nB\n<!-- AI-SDLC-LIFECYCLE-END -->${HUMAN_SUFFIX}`;
  } else if (opts.withMarkers !== false) {
    body = `${HUMAN_PREFIX}<!-- AI-SDLC-LIFECYCLE-START -->\nStale lifecycle block\n<!-- AI-SDLC-LIFECYCLE-END -->${HUMAN_SUFFIX}`;
  }

  fs.writeFileSync(prBodyAbsPath, body, 'utf-8');
  return { tmpDir, prBodyRelPath, prBodyAbsPath, changeDir };
}

export function cleanupChg089Workspace(tmpDir?: string | null): void {
  if (!tmpDir) return;
  try {
    fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  } catch {
    // ignore cleanup errors
  }
}
