// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/uc-084-gherkin-sb-lc-compiler.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "valid PDaC v0.3 \"SB-*\" and active \"LC-*\" artifacts exist with matching step definitions"],
  ['when', "\"aisdlc gherkin extract\", \"aisdlc verify gherkin\", \"pnpm run test:bdd\", and \"aisdlc verify testing\" execute"],
  ['then', "\".feature\" files are compiled byte-identically with \"# language: en|es\" and \"@LC-* @invalid @sneak-path\" Scenario Outlines"],
  ['given', "\"aisdlc verify gherkin\" reports 0 \"AISDLC005\" errors across all 5 polyglot languages"],
  ['given', "\"bdd-runner.ts\" emits a fresh \"reports/verification-evidence.json\" passing \"AISDLC006\" and \"PRODUCT080\"-\"PRODUCT081\""],
  ['given', "\"pnpm run test:bdd\" executes both the root \"tests/steps\" suite and \"examples/sentinel-core\""],
  ['given', "a workspace state with \"<boundary_condition>\""],
  ['when', "\"<command>\" runs against the repository"],
  ['then', "the verifier produces \"<expected_outcome>\""],
  ['given', "a compiled \".feature\" containing an undefined step or a stale \"reports/verification-evidence.json\""],
  ['when', "\"aisdlc verify gherkin\" or \"aisdlc verify testing\" executes"],
  ['then', "deterministic blocking diagnostics \"AISDLC005\" or \"AISDLC006\" are emitted"],
  ['given', "the command exits with non-zero status \"1\""],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
