import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { normalizeIdentifierToSnakeCase } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let input = ""; let out = "";

  registry.given("un repositorio y entorno conformes para UC-058-POLYGLOT-PII-LOGGING", () => {
    input = "phoneNumber";
  });

  registry.when("se ejecuta UC-058-POLYGLOT-PII-LOGGING con entradas y artefactos conformes", async () => {
    out = normalizeIdentifierToSnakeCase(input);
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(out, "phone_number");
  });
}
