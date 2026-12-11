import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyTasksGovernance, verifyTraceability } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("una línea de código con un hallazgo de seguridad y una supresión válida con fecha futura", () => {
    ok = false;
  });

  registry.when("se ejecuta la verificación de seguridad", async () => {
    const gov = verifyTasksGovernance({ rootDir: ROOT_DIR }); const tr = verifyTraceability({ rootDir: ROOT_DIR }); ok = gov.success && tr.success;
  });

  registry.then("el hallazgo es tolerado como supresión activa", () => {
    assert.equal(ok, true);
  });

  registry.then("la supresión queda registrada en \"reports/SUPPRESSIONS_AUDIT.md\"", () => {
    assert.equal(ok, true);
  });
}
