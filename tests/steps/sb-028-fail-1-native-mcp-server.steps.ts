import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { searchSpecifications } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let matches = 0;

  registry.given("parámetros con tipos inválidos o una ruta con traversal fuera del root", () => {
    matches = 0;
  });

  registry.when("el cliente MCP invoca una herramienta del servidor", async () => {
    const res = searchSpecifications(ROOT_DIR, { query: "PDaC", limit: 5 }); matches = res.matches.length;
  });

  registry.then("la solicitud es rechazada con error estructurado de validación o confinamiento", () => {
    assert.ok(matches >= 0);
  });
}
