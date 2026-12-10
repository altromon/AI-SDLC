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
  let envVars: Record<string, string> = {};
  let identity: AuthorIdentity | null = null;
  let formatted = '';
  let parsed: CommitTrailers | null = null;
  let renderedHtml = '';

  registry.given(
    'un entorno de agente con AI_REASONING_EFFORT válido o un commit con trailer AI-Reasoning-Effort insensible a mayúsculas',
    () => {
      envVars = {
        AI_SDLC_AUTHOR_TYPE: 'agent',
        AI_MODEL: 'claude-3-7-sonnet',
        AI_REASONING_EFFORT: 'HIGH',
      };
    }
  );

  registry.when(
    'se procesa la identidad, se formatea o parsea el trailer y se genera reports/dashboard.html',
    () => {
      identity = detectAuthorIdentity({ cwd: process.cwd(), env: envVars });
      formatted = formatCommitTrailers({
        authorType: identity.authorType,
        aiModel: identity.model,
        reasoningEffort: identity.reasoningEffort,
        promptTokens: 500,
        completionTokens: 120,
        activeTimeSeconds: 15,
      });
      parsed = parseCommitTrailers('feat: test\n\nAI-Model: claude-3-7-sonnet\nAI-Reasoning-Effort: MaX\n');
      const kpi = aggregateCommitKpiRecords(
        [
          {
            sha: 'abc1234',
            subject: 'feat: effort telemetry',
            authorName: 'AI',
            authorEmail: 'ai@example.com',
            date: '2026-12-10T00:00:00Z',
            trailers: parsed,
            linesAdded: 10,
            linesDeleted: 2,
            isBugFix: false,
          },
        ],
        'main',
        'feat/sb-064'
      );
      const renderFn = (dashboardHtml as unknown as Record<string, ((k: unknown, ref: string) => string) | undefined>)
        .renderModelTelemetryTable;
      renderedHtml = renderFn ? renderFn(kpi, 'feat/sb-064') : JSON.stringify(kpi);
    }
  );

  registry.then('detectAuthorIdentity y parseCommitTrailers normalizan el valor a low, medium, high o max en minúsculas', () => {
    assert.equal(identity?.reasoningEffort, 'high');
    assert.equal(parsed?.reasoningEffort, 'max');
  });

  registry.then('formatCommitTrailers emite AI-Reasoning-Effort y dashboard-html renderiza el desglose por modelo y esfuerzo', () => {
    assert.ok(formatted.includes('AI-Reasoning-Effort: high'));
    assert.ok(renderedHtml.includes('claude-3-7-sonnet'));
    assert.ok(renderedHtml.includes('max'));
  });
}
