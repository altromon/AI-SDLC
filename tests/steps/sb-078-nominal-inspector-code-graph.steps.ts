import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { searchSpecifications } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let matches = 0;

  registry.given("un repositorio y entorno conformes para UC-078-INSPECTOR-CODE-GRAPH", () => {
    matches = 0;
  });

  registry.when("se ejecuta UC-078-INSPECTOR-CODE-GRAPH con entradas y artefactos conformes", async () => {
    const res = searchSpecifications(ROOT_DIR, { query: "PDaC", limit: 5 }); matches = res.matches.length;
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.ok(matches > 0);
  });
}
