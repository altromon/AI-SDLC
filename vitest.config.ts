import { defineConfig } from 'vitest/config';

const isStrykerSandbox = process.cwd().includes('.stryker-tmp');
const strykerInclude = process.env.STRYKER_TEST_INCLUDE
  ? process.env.STRYKER_TEST_INCLUDE.split(',').map((s) => s.trim()).filter(Boolean)
  : ['packages/*/tests/**/*.spec.ts', 'tests/unit/**/*.spec.ts'];

export default defineConfig({
  test: {
    globals: true,
    include: isStrykerSandbox
      ? strykerInclude
      : [
          'packages/*/tests/**/*.spec.ts',
          'tests/unit/**/*.spec.ts',
          'tests/steps/**/*.spec.ts',
          'examples/sentinel-core/tests/**/*.spec.ts',
        ],
    ...(isStrykerSandbox
      ? {
          testTimeout: 30000,
          exclude: [
            '**/node_modules/**',
            '**/dist/**',
            'packages/mcp/tests/mcp-server.spec.ts',
            'packages/core/tests/m4-gherkin.spec.ts',
            'packages/cli/tests/cli.spec.ts',
            'packages/cli/tests/verify-json.spec.ts',
            'packages/cli/tests/check.spec.ts',
            'packages/cli/tests/m1-cli-wiring.spec.ts',
            'packages/core/tests/m4-bdd-runner.spec.ts',
            'packages/core/tests/executable-coding-rules.spec.ts',
            'packages/core/tests/chg-085-graph-inspector-export.spec.ts',
            'packages/cli/tests/verify-licenses.spec.ts',
            'packages/cli/tests/standalone-project.spec.ts',
            'packages/core/tests/agent-native-configs-drift.spec.ts',
            'packages/core/tests/schemas-scribe.spec.ts',
            'packages/core/tests/chg-091-manuals-and-site.spec.ts',
            'packages/core/tests/dashboard.spec.ts',
            'packages/core/tests/inspector.spec.ts',
            'packages/core/tests/skill-evals.spec.ts',
            'packages/core/tests/m3-git.spec.ts',
            'packages/cli/tests/inspect.spec.ts',
            'packages/cli/tests/dashboard-cli.spec.ts',
            'packages/cli/tests/check-helpers.spec.ts',
            'packages/cli/tests/verify-security-composite-helpers.spec.ts',
            'packages/cli/tests/verify-mutation-cli.spec.ts',
            'packages/cli/tests/kpi-cli.spec.ts',
            'packages/cli/tests/verify-async-skills-paths.spec.ts',
            'packages/cli/tests/verify-all-security-branches.spec.ts',
          ],
        }
      : {}),
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
      thresholds: {
        lines: 89,
        branches: 82,
        functions: 96,
        statements: 89,
      },
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/tests/**',
        '**/templates/**',
        '**/examples/**',
        '**/scripts/**',
        '**/*.config.ts',
        'packages/*/bin/**',
      ],
    },
  },
});
