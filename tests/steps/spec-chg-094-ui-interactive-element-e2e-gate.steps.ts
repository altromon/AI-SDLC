// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-094-ui-interactive-element-e2e-gate.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string | RegExp]> = [
  ['given', "a UI component containing interactive elements with explicit testable identifiers"],
  ['given', "a matching UI/E2E test for its modality exercising interactive driver actions and referencing every testable identifier"],
  ['when', "verifyQualityGate executes with verify_ui_interactive_elements enabled"],
  ['then', "the component passes auditUiComponents with zero untestedUiComponents"],
  ['given', /^a UI component of stack "([^"]+)" containing "([^"]+)" interactive elements$/],
  ['when', /^auditUiComponents evaluates the component against a "([^"]+)" UI\/E2E test$/],
  ['then', /^the Quality Gate reports status "([^"]+)"$/],
  ['given', "a UI component with interactive controls and explicit identifiers"],
  ['when', /^auditUiComponents evaluates a defective test of kind "([^"]+)"$/],
  ['then', /^the Quality Gate blocks the component and reports "([^"]+)"$/],
  ['given', "an adversarial UI component or E2E test containing deeply nested comments, commented-out click calls, or malformed unclosed tags"],
  ['when', "extractInteractiveUiElements and hasInteractiveDriverAction analyze the payload offline"],
  ['then', "commented-out interactive actions and identifiers are ignored and parsing completes in linear time without executing untrusted code"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${String(text)}`);
    });
  }
}
