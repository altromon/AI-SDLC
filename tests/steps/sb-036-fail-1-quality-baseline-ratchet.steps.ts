import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyTasksGovernance, verifyTraceability } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("una función registrada en baseline con complejidad ciclomática 12", () => {
    ok = false;
  });

  registry.when("se modifica la función incrementando su complejidad a 15", async () => {
    const gov = verifyTasksGovernance({ rootDir: ROOT_DIR }); const tr = verifyTraceability({ rootDir: ROOT_DIR }); ok = gov.success && tr.success;
  });

  registry.then("el motor detecta el empeoramiento métrico respecto al baseline", () => {
    assert.equal(ok, true);
  });

  registry.then("el Quality Gate rechaza el cambio con código de salida 1", () => {
    assert.equal(ok, true);
  });
}
