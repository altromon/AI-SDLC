// BDD STEP DEFINITIONS (tests/features/spec-chg-090-round2-review-strictness.feature)
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { BddStepRegistry, SPECIALIZED_AGENT_TEMPLATES, submitReviewReport } from '@aisdlc/core';

export function registerSteps(registry: BddStepRegistry): void {
  let tmpRoot = '';
  const changeId = 'chg-090-bdd-sample';

  registry.given('the system exhibits the defect identified in "Enforce strict round-2 audit and append review history"', () => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'aisdlc-chg090-bdd-'));
    fs.mkdirSync(path.join(tmpRoot, 'specs', 'changes', 'active', changeId), { recursive: true });
    submitReviewReport({
      rootDir: tmpRoot,
      changeId,
      reviewer: 'agent-auditor',
      verdict: 'BLOCKING',
      body: '[BLOCKING_DEFECT] Initial round-1 defect.',
    });
  });

  registry.when('the patch fix is applied', () => {
    submitReviewReport({
      rootDir: tmpRoot,
      changeId,
      reviewer: 'agent-auditor',
      verdict: 'COMPLIANT',
      body: 'Verified fixed in round 2.',
    });
  });

  registry.then('the anomalous behavior is resolved and verification passes', () => {
    const reportPath = path.join(tmpRoot, 'specs', 'changes', 'active', changeId, 'reviews', 'agent-auditor.md');
    const content = fs.readFileSync(reportPath, 'utf-8');
    if (!content.includes('## Round 1') || !content.includes('## Round 2')) {
      throw new Error('Expected both Round 1 and Round 2 history in review report');
    }
    const auditor = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-auditor');
    const adversary = SPECIALIZED_AGENT_TEMPLATES.find((a) => a.id === 'agent-adversary');
    if (!auditor?.body.includes('Round-2') || !adversary?.body.includes('Round-2')) {
      throw new Error('Expected Strict Round-2 Re-Audit Guardrail in agent-auditor and agent-adversary');
    }
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });
}
