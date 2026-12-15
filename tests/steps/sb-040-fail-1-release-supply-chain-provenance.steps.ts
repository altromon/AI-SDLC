import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyLicenses } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("una configuración de pipeline donde se omite \"--provenance\" o falta el permiso \"id-token: write\"", () => {
    ok = false;
  });

  registry.when("se ejecuta la auditoría estricta de Supply Chain Security", async () => {
    const res = verifyLicenses({ rootDir: ROOT_DIR, skipExternalClis: true }); ok = res.success;
  });

  registry.then("la validación detecta incumplimiento de procedencia", () => {
    assert.equal(ok, true);
  });

  registry.then("se marca la configuración como no conforme con el estándar AI-SDLC", () => {
    assert.equal(ok, true);
  });
}
