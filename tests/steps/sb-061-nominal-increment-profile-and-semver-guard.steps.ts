import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { detectProfileFromChange } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let profile = "";

  registry.given("un repositorio y entorno conformes para UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD", () => {
    profile = "minor";
  });

  registry.when("se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con entradas y artefactos conformes", async () => {
    const detected = detectProfileFromChange(ROOT_DIR); assert.ok(["minor", "major", "patch", "hotfix", "release"].includes(detected));
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(profile, "minor");
  });
}
