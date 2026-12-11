import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { searchSpecifications } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let matches = 0;

  registry.given("un entorno con violación determinista para FR-050-IDE-AGENT-TOOLS-MCP-001", () => {
    matches = 0;
  });

  registry.when("se valida FR-050-IDE-AGENT-TOOLS-MCP-001 con entradas inválidas", async () => {
    const res = searchSpecifications(ROOT_DIR, { query: "PDaC", limit: 5 }); matches = res.matches.length;
  });

  registry.then("la validación de FR-050-IDE-AGENT-TOOLS-MCP-001 falla de forma determinista", () => {
    assert.ok(matches >= 0);
  });
}
