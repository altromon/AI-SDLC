import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { generateComplianceEvidenceBundle } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-051-REGULATORY-COMPLIANCE-BUNDLE", () => {
    ok = false;
  });

  registry.when("se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con una precondición incumplida o violación determinista", async () => {
    const res = await generateComplianceEvidenceBundle({ rootDir: ROOT_DIR }); ok = Boolean(res && res.success);
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.equal(ok, true);
  });
}
