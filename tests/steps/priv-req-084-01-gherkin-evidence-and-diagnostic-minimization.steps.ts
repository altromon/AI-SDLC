// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/privacy/priv-req-084-01-gherkin-evidence-and-diagnostic-minimization.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "a repository located under \"/Users/operator/workspace\" with Git author email \"dev@example.com\" and secret environment variables set"],
  ['when', "\"aisdlc gherkin extract\" and \"pnpm run test:bdd\" execute to compile \".feature\" files and emit \"reports/verification-evidence.json\""],
  ['then', "compiled \".feature\" headers and comments contain only deterministic \"# language: en|es\" directives, tags, and structured SB/LC clauses"],
  ['given', "\"reports/verification-evidence.json\" contains only closed-schema fields with zero occurrences of \"/Users/operator\", \"dev@example.com\", or environment secrets"],
  ['given', "a workspace under \"<host_path_prefix>\" triggering diagnostic \"<diagnostic_code>\""],
  ['when', "\"<command>\" executes with JSON and text output"],
  ['then', "every emitted file path is normalized relative to \"repoRoot\" using POSIX separators"],
  ['given', "the diagnostic output contains zero occurrences of \"<host_path_prefix>\", Git author emails, or environment secrets"],
  ['given', "\"reports/verification-evidence.json\" contains an undeclared field such as \"operator-email\" or \"host-path\""],
  ['when', "\"aisdlc verify testing\" validates the evidence file against \"verification-evidence.schema.json\""],
  ['then', "diagnostic \"PRODUCT080\" rejects the undeclared field using its RFC 6901 JSON Pointer without echoing raw PII values"],
  ['given', "the command exits with status \"1\""],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
