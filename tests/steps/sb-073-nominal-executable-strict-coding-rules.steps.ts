import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyTasksGovernance, verifyTraceability } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("un repositorio y entorno conformes para UC-073-EXECUTABLE-STRICT-CODING-RULES", () => {
    ok = false;
  });

  registry.when("se ejecuta UC-073-EXECUTABLE-STRICT-CODING-RULES con entradas y artefactos conformes", async () => {
    const gov = verifyTasksGovernance({ rootDir: ROOT_DIR }); const tr = verifyTraceability({ rootDir: ROOT_DIR }); ok = gov.success && tr.success;
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(ok, true);
  });
}
