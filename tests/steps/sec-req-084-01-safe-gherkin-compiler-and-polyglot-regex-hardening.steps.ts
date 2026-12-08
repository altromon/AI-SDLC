// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-084-01-safe-gherkin-compiler-and-polyglot-regex-hardening.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "an \"SB-*\" or \"LC-*\" artifact containing a newline-injected \"Scenario:\" directive or unescaped \"|\" delimiter in a trigger"],
  ['when', "\"aisdlc gherkin extract\" compiles the artifact"],
  ['then', "no injected \"Scenario:\" or forged \"@tag\" directive is emitted into the compiled \".feature\" file"],
  ['given', "any table cell delimiter is deterministically escaped or compilation fails closed with exit status \"1\""],
  ['given', "a feature output target or scaffold path containing \"..\" or a symlink pointing outside \"repoRoot\""],
  ['when', "\"aisdlc gherkin extract\" or polyglot scaffolding attempts to write the file"],
  ['then', "execution fails closed with exit status \"1\""],
  ['given', "zero files outside the confined output directory are created or modified"],
  ['given', "a polyglot step file containing a catastrophic-backtracking regex pattern such as \"(a+)+$\""],
  ['when', "\"aisdlc verify gherkin\" evaluates \"AISDLC005\" step bindings"],
  ['then', "the unsafe regex is rejected deterministically in bounded time without hanging"],
  ['given', "the gate fails closed with exit status \"1\""],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
