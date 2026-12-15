import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { generateSecuritySarifReport, parseSarifDocument } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sarifStr = ""; let parseOk = false; let count = 0;

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-059-POLYGLOT-CLI-ORCHESTRATION", () => {
    sarifStr = JSON.stringify({ version: "1.0", runs: "invalid" });
  });

  registry.when("se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con una precondición incumplida o violación determinista", async () => {
    try { const doc = parseSarifDocument(sarifStr); parseOk = Array.isArray(doc.findings); count = doc.findings.length; } catch { parseOk = false; }
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.equal(parseOk, false);
  });
}
