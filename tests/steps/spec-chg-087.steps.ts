// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-087.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', /^a realistic native report fixture for engine "([^"]+)" with known mutant counts and no local mutation tool installed$/],
  ['when', /^"aisdlc verify mutation --engine ([^"]+) --report ([^"]+)" evaluates gate "AISDLC007"$/],
  ['then', /^the normalized summary counts and score equal the expected deterministic values for "([^"]+)"$/],
  ['given', "normalizing the same fixture twice produces identical summaries without spawning any engine tool"],
  ['given', "a polyglot workspace in which TypeScript and Python stacks are auto-detected"],
  ['given', "a quality-baseline.json with existing AST violations and mutation.engines entries for detected and non-evaluated engines"],
  ['given', "valid native reports for every detected engine meeting their own baselines and min_mutation_score"],
  ['when', "\"aisdlc verify mutation --update-baseline\" is executed without \"--engine\""],
  ['then', "every auto-detected engine is evaluated and gate \"AISDLC007\" transitions to \"GATE-PASSED\" with exit code 0"],
  ['given', "text and \"--json\" outputs list each evaluated engine with its own score, baseline, and verdict"],
  ['given', /^"quality-baseline\.json" updates each evaluated engine under "mutation\.engines\.([^"]+)" while preserving AST violations and non-evaluated engine baselines$/],
  ['given', "a multi-stack workspace with a valid PITest report"],
  ['when', "\"aisdlc verify mutation --engine pitest\" is executed"],
  ['then', "only the \"pitest\" engine is resolved and evaluated while other stacks are untouched"],
  ['when', "\"aisdlc verify mutation --engine invalid-engine\" is executed"],
  ['then', "gate \"AISDLC007\" transitions to \"GATE-BLOCKED\" with a non-zero exit code listing all six supported engine ids"],
  ['given', "a Stryker-only workspace whose quality-baseline.json contains only the legacy CHG-086 top-level mutation block without mutation.engines"],
  ['given', "a valid Stryker report meeting or regressing below the legacy baseline"],
  ['when', "\"aisdlc verify mutation\" evaluates gate \"AISDLC007\" without \"--engine\""],
  ['then', "\"stryker-js\" ratchets against the legacy top-level mutation baseline with unchanged CHG-086 verdict and output fields"],
  ['given', "a score below the legacy baseline blocks gate \"AISDLC007\""],
  ['given', "a multi-stack workspace with per-engine baselines and ratchet mode enabled"],
  ['given', "reports where one engine scores below its own baseline while sibling engines exceed theirs"],
  ['when', "\"aisdlc verify mutation --update-baseline\" evaluates gate \"AISDLC007\""],
  ['then', "gate \"AISDLC007\" transitions to \"GATE-BLOCKED\" with a non-zero exit code naming the regressing engine, score, threshold, and delta"],
  ['given', "\"quality-baseline.json\" is not modified"],
  ['given', "a Rust workspace whose detected engine is \"cargo-mutants\" and the tool is not resolvable on trusted PATH"],
  ['when', "\"aisdlc verify mutation --run\" evaluates gate \"AISDLC007\""],
  ['then', "gate \"AISDLC007\" transitions from \"ENGINE-RESOLUTION\" to \"GATE-BLOCKED\" with a non-zero exit code naming \"cargo-mutants\" and an install remediation"],
  ['given', "\"aisdlc doctor\" reports \"cargo-mutants\" as unavailable at warning severity with the same remediation"],
  ['given', /^engine "([^"]+)" targeting report "([^"]+)" with defect "([^"]+)"$/],
  ['when', "\"aisdlc verify mutation\" normalizes the report during \"REPORT-NORMALIZING\""],
  ['then', /^gate "AISDLC007" transitions to "GATE-BLOCKED" with a non-zero exit code naming "([^"]+)" and "([^"]+)"$/],
  ['given', "no baseline is updated"],
  ['given', /^a polyglot workspace invoking "aisdlc verify mutation --run" with "([^"]+)" payload "([^"]+)"$/],
  ['when', "\"@aisdlc/core\" validates the closed six-engine allowlist and resolves binaries from trusted system PATH"],
  ['then', "gate \"AISDLC007\" transitions to \"GATE-BLOCKED\" with a non-zero exit code"],
  ['given', "no shell process or workspace-local shim is executed"],
  ['given', /^a malicious payload for "([^"]+)" containing "([^"]+)"$/],
  ['when', "\"@aisdlc/core\" normalizes the report or loads \"quality-baseline.json\""],
  ['given', "no external entity is resolved, \"Object.prototype\" remains unpolluted, and \"quality-baseline.json\" is untouched"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
