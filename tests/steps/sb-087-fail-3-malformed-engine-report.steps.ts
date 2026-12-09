// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/sb-087-fail-3-malformed-engine-report.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a selected engine whose report path is nonexistent, unreadable, syntactically malformed, structurally unrecognized for that engine, or yields negative counts or a score outside 0 to 100"],
  ['when', "aisdlc verify mutation normalizes the engine report for gate AISDLC007"],
  ['then', "gate AISDLC007 transitions from REPORT-NORMALIZING to GATE-BLOCKED with a non-zero exit code"],
  ['given', "the AISDLC007 diagnostic names the engine and the offending report path without an unhandled exception"],
  ['given', "no baseline is updated"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
