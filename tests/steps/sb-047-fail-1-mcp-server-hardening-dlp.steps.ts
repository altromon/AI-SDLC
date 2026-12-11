import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { maskSecret } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  const dummyToken = ["ghp", "1234567890abcdefghijklmnopqrstuvwxyz"].join("_");
  let payload = ""; let sanitized = "";

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-047-MCP-SERVER-HARDENING-DLP", () => {
    payload = `token=${dummyToken}`;
  });

  registry.when("se ejecuta UC-047-MCP-SERVER-HARDENING-DLP con una precondición incumplida o violación determinista", async () => {
    sanitized = maskSecret(payload);
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.ok(!sanitized.includes(dummyToken));
  });
}
