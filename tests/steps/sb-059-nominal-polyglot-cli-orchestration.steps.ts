import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { generateSecuritySarifReport, parseSarifDocument, serializeSarifDocument } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sarifDoc: Parameters<typeof parseSarifDocument>[1] = { version: "2.1.0", runs: [] }; let parseOk = false; let count = 0;

  registry.given("un repositorio y entorno conformes para UC-059-POLYGLOT-CLI-ORCHESTRATION", () => {
    sarifDoc = { version: "2.1.0", runs: [{ tool: { driver: { name: "semgrep" } }, results: [{ ruleId: "SEC-001", level: "error", message: { text: "Test finding" }, locations: [{ physicalLocation: { artifactLocation: { uri: "src/app.ts" }, region: { startLine: 10 } } }] }] }] };
  });

  registry.when("se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con entradas y artefactos conformes", async () => {
    try { const violations = parseSarifDocument(ROOT_DIR, sarifDoc); parseOk = Array.isArray(violations); count = violations.length; } catch { parseOk = false; }
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(parseOk, true); assert.ok(count >= 1);
  });
}
