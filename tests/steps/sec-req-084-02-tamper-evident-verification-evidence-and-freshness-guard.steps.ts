// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-084-02-tamper-evident-verification-evidence-and-freshness-guard.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "\"reports/verification-evidence.json\" contains a forged citation digest, duplicate \"test-id\", or unpermitted property"],
  ['when', "\"aisdlc verify testing\" evaluates verification evidence"],
  ['then', "blocking diagnostics \"PRODUCT080\", \"PRODUCT081\", or \"AISDLC006\" are emitted"],
  ['given', "the command exits with status \"1\""],
  ['given', "\"reports/verification-evidence.json\" was emitted prior to a single-byte edit in a cited \"SB-*\" or \"FR-*\" artifact"],
  ['when', "\"aisdlc verify testing\" runs without re-executing BDD tests"],
  ['then', "diagnostic \"AISDLC006\" rejects the stale digest and exits with status \"1\""],
  ['given', "\"reports/verification-evidence.json\" is a symlink targeting a file outside \"repoRoot\""],
  ['when', "\"bdd-runner.ts\" or \"aisdlc verify testing\" accesses the evidence file"],
  ['then', "access is rejected fail-closed with exit status \"1\" without reading or overwriting the external target"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
