import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { detectPromptInjection } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let payload = ""; let findings: unknown[] = [];

  registry.given("un repositorio y entorno conformes para UC-047-MCP-SERVER-HARDENING-DLP", () => {
    payload = "safe-public-status=ok";
  });

  registry.when("se ejecuta UC-047-MCP-SERVER-HARDENING-DLP con entradas y artefactos conformes", async () => {
    findings = detectPromptInjection(payload);
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(findings.length, 0);
  });
}
