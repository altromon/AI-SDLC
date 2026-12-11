import assert from 'node:assert/strict';
import {
  BddStepRegistry,
  aggregateCommitKpiRecords,
  detectAuthorIdentity,
  formatCommitTrailers,
  parseCommitTrailers,
  type AuthorIdentity,
  type CommitTrailers,
} from '../../packages/core/src/index.js';
import * as dashboardHtml from '../../packages/core/src/reporters/dashboard-html.js';

export function registerSteps(registry: BddStepRegistry): void {
  let invalidEnv: Record<string, string> = {};
  let identity: AuthorIdentity | null = null;
  let parsedInvalid: CommitTrailers | null = null;
  let parsedMissing: CommitTrailers | null = null;
  let formatted = '';

  registry.given(
    'un commit o entorno sin trailer AI-Reasoning-Effort o con un valor fuera de low, medium, high y max',
    () => {
      invalidEnv = {
        AI_SDLC_AUTHOR_TYPE: 'agent',
        AI_MODEL: 'claude-3-7-sonnet',
        AI_REASONING_EFFORT: 'extreme-invalid',
      };
    }
  );

  registry.when('detectAuthorIdentity, parseCommitTrailers y el generador de Dashboard procesan los metadatos', () => {
    identity = detectAuthorIdentity({ cwd: process.cwd(), env: invalidEnv });
    parsedInvalid = parseCommitTrailers('feat: invalid\n\nAI-Reasoning-Effort: ultra\n');
    parsedMissing = parseCommitTrailers('feat: missing\n\nAI-Model: gpt-5\n');
    formatted = formatCommitTrailers({
      authorType: identity.authorType,
      aiModel: identity.model,
      reasoningEffort: identity.reasoningEffort,
    });
  });

  registry.then('el valor inválido se descarta como undefined y prepare-commit-msg no inyecta un trailer inválido', () => {
    assert.equal(identity?.reasoningEffort, undefined);
    assert.equal(parsedInvalid?.reasoningEffort, undefined);
    assert.equal(parsedMissing?.reasoningEffort, undefined);
    assert.equal(formatted.includes('AI-Reasoning-Effort'), false);
  });

  registry.then('el Dashboard agrupa esos commits bajo unspecified sin errores ni alteración de totales', () => {
    const kpi = aggregateCommitKpiRecords(
      [
        {
          sha: 'def5678',
          subject: 'feat: no effort',
          authorName: 'AI',
          authorEmail: 'ai@example.com',
          date: '2026-12-10T00:00:00Z',
          trailers: parsedMissing!,
          linesAdded: 5,
          linesDeleted: 1,
          isBugFix: false,
        },
      ],
      'main',
      'feat/sb-064-invalid'
    );
    assert.equal(kpi.totalCommits, 1);
    assert.equal(typeof dashboardHtml.renderModelTelemetryTable, 'function');
    const renderedHtml = dashboardHtml.renderModelTelemetryTable(kpi, 'feat/sb-064-invalid');
    assert.ok(renderedHtml.includes('unspecified'));
  });
}
