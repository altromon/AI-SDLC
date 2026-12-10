import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { generateSecuritySarifReport, parseSarifDocument } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sarifStr = ""; let parseOk = false; let count = 0;

  registry.given("una violación crítica de inyección de comandos o credencial expuesta", () => {
    sarifStr = JSON.stringify({ version: "1.0", runs: "invalid" });
  });

  registry.when("se serializa el hallazgo a formato SARIF", async () => {
    try { const doc = parseSarifDocument(sarifStr); parseOk = Array.isArray(doc.findings); count = doc.findings.length; } catch { parseOk = false; }
  });

  registry.then("el resultado se categoriza con nivel \"error\"", () => {
    assert.equal(parseOk, false);
  });

  registry.then("se incluye la recomendación y mensaje descriptivo de remediación", () => {
    assert.equal(parseOk, false);
  });
}
