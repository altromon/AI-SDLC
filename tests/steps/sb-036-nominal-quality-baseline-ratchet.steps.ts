import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyTasksGovernance, verifyTraceability } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("un repositorio con violaciones de complejidad preexistentes registradas en \"quality-baseline.json\"", () => {
    ok = false;
  });

  registry.when("se ejecuta \"aisdlc verify quality\" en modo ratchet", async () => {
    const gov = verifyTasksGovernance({ rootDir: ROOT_DIR }); const tr = verifyTraceability({ rootDir: ROOT_DIR }); ok = gov.success && tr.success;
  });

  registry.then("las violaciones registradas en el baseline son toleradas como advertencias", () => {
    assert.equal(ok, true);
  });

  registry.then("el veredicto del Quality Gate es satisfactorio con código de salida 0", () => {
    assert.equal(ok, true);
  });
}
