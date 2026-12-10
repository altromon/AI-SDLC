import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyLicenses } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("un repositorio y entorno conformes para UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS", () => {
    ok = false;
  });

  registry.when("se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con entradas y artefactos conformes", async () => {
    const res = verifyLicenses({ rootDir: ROOT_DIR, skipExternalClis: true }); ok = res.success;
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(ok, true);
  });
}
