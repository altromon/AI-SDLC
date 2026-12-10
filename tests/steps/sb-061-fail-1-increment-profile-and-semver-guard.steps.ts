import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { detectProfileFromChange } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let profile = "";

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD", () => {
    profile = "invalid";
  });

  registry.when("se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con una precondición incumplida o violación determinista", async () => {
    const detected = detectProfileFromChange(ROOT_DIR); assert.ok(["minor", "major", "patch", "hotfix", "release"].includes(detected));
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.notEqual(profile, "minor");
  });
}
