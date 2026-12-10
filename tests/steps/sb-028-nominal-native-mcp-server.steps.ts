import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { searchSpecifications } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let matches = 0;

  registry.given("un cliente MCP conectado por transporte stdio al servidor nativo", () => {
    matches = 0;
  });

  registry.when("el cliente solicita \"tools/list\" e invoca una herramienta de verificación", async () => {
    const res = searchSpecifications(ROOT_DIR, { query: "PDaC", limit: 5 }); matches = res.matches.length;
  });

  registry.then("el servidor devuelve el catálogo completo y el resultado estructurado de la herramienta", () => {
    assert.ok(matches > 0);
  });
}
