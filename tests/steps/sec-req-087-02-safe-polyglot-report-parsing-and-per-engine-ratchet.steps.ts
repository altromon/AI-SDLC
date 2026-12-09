// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/security/sec-req-087-02-safe-polyglot-report-parsing-and-per-engine-ratchet.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', /^a PITest report "mutations\.xml" containing "([^"]+)"$/],
  ['when', "\"@aisdlc/core\" normalizes the \"pitest\" report during \"REPORT-NORMALIZING\""],
  ['then', "gate \"AISDLC007\" transitions to \"GATE-BLOCKED\" with a diagnostic naming \"pitest\""],
  ['given', "no external entity is resolved and no entity expansion occurs"],
  ['given', /^a "([^"]+)" report or "quality-baseline\.json" containing "([^"]+)"$/],
  ['when', "\"@aisdlc/core\" normalizes and evaluates gate \"AISDLC007\" with \"ratchet_mode: true\""],
  ['then', "gate \"AISDLC007\" transitions to \"GATE-BLOCKED\" with a non-zero exit code"],
  ['given', "\"Object.prototype\" remains unpolluted and \"quality-baseline.json\" is not overwritten"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
