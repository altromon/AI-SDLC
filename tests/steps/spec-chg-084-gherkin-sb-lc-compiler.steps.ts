// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-084-gherkin-sb-lc-compiler.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "valid PDaC v0.3 \"SB-*\" and active \"LC-*\" artifacts with implemented step definitions exist"],
  ['when', "\"aisdlc gherkin extract\", \"aisdlc verify gherkin\", \"pnpm run test:bdd\", and \"aisdlc verify testing\" execute"],
  ['then', "compiled \".feature\" files start with \"# language: en\" or \"# language: es\" and are byte-identical across consecutive runs"],
  ['given', "each active \"LC-*\" with non-empty complement emits a \"@LC-* @invalid @sneak-path\" Scenario Outline with sorted \"(non-terminal states x triggers) \\ transitions\" rows"],
  ['given', "\"aisdlc verify gherkin\" reports 0 \"AISDLC005\" errors across TypeScript, Python, Go, Rust, and C#"],
  ['given', "\"bdd-runner.ts\" emits a fresh \"reports/verification-evidence.json\" passing \"AISDLC006\" and \"PRODUCT080\"-\"PRODUCT081\""],
  ['given', "\"pnpm run test:bdd\" executes both root \"tests/steps\" and \"examples/sentinel-core/tests/steps\" with exit code \"0\""],
  ['given', "a fixture repository configured with \"<boundary_case>\""],
  ['when', "\"<command>\" runs"],
  ['then', "the deterministic result matches \"<expected_outcome>\""],
  ['given', "a compiled \".feature\" with an undefined step or a repository missing \"reports/verification-evidence.json\""],
  ['when', "\"aisdlc verify gherkin\" or \"aisdlc verify testing\" executes"],
  ['then', "deterministic blocking diagnostics \"AISDLC005\" or \"AISDLC006\" are emitted with exit status \"1\""],
  ['given', "untrusted SB/LC fields with newline or pipe injection, symlinked output targets, nested-quantifier step regexes \"(a+)+$\", or shell metacharacters in runner arguments"],
  ['when', "the compiler, step verifier, BDD runner, or verify testing executes"],
  ['then', "injection and symlink escapes are blocked fail-closed without executing shell commands or writing outside repoRoot"],
  ['given', "a workspace under \"/Users/operator/repo\" with Git author email \"dev@example.com\" and secret environment variables set"],
  ['when', "\"aisdlc gherkin extract\", \"pnpm run test:bdd\", \"aisdlc verify gherkin\", and \"aisdlc verify testing\" run"],
  ['then', "compiled \".feature\" files, \"reports/verification-evidence.json\", and all diagnostics contain only repoRoot-relative POSIX paths and closed-schema fields with zero PII leakage"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
