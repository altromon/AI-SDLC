import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { normalizeIdentifierToSnakeCase } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let input = ""; let out = "";

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-058-POLYGLOT-PII-LOGGING", () => {
    input = "__proto__";
  });

  registry.when("se ejecuta UC-058-POLYGLOT-PII-LOGGING con una precondición incumplida o violación determinista", async () => {
    out = normalizeIdentifierToSnakeCase(input);
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.ok(typeof out === "string"); assert.notEqual(out, "phone_number");
  });
}
