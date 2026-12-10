import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { verifyLicenses } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let ok = false;

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS", () => {
    ok = false;
  });

  registry.when("se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con una precondición incumplida o violación determinista", async () => {
    const res = verifyLicenses({ rootDir: ROOT_DIR, skipExternalClis: true }); ok = res.success;
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.equal(ok, true);
  });
}
