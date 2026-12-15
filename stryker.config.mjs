/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: 'pnpm',
  plugins: ['@stryker-mutator/vitest-runner'],
  testRunner: 'vitest',
  vitest: {
    configFile: 'vitest.config.ts',
    related: true,
  },
  concurrency: 4,
  dryRunTimeoutMinutes: 20,
  timeoutMS: 10000,
  timeoutFactor: 2,
  disableTypeChecks: '**/*.ts',
  coverageAnalysis: 'perTest',
  mutate: [
    'packages/core/src/**/*.ts',
    'packages/cli/src/**/*.ts',
    'packages/mcp/src/**/*.ts',
    '!**/*.d.ts',
    '!**/*.spec.ts',
    '!**/*.test.ts',
  ],
  reporters: ['json', 'clear-text', 'progress', 'html'],
  jsonReporter: {
    fileName: 'reports/mutation/mutation.json',
  },
  htmlReporter: {
    fileName: 'reports/mutation/index.html',
  },
  incrementalFile: 'reports/mutation/stryker-incremental.json',
  ignoreStatic: true,
  tempDirName: '.stryker-tmp',
  cleanTempDir: 'always',
  fileLogLevel: 'info',
};

export default config;
