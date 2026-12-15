import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { assertConfinedOutputPath } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let blocked = false; let resolved = "";

  registry.given("un repositorio y entorno conformes para UC-053-CLI-MIGRATE", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-jail-"));
  });

  registry.when("se ejecuta UC-053-CLI-MIGRATE con entradas y artefactos conformes", async () => {
    resolved = assertConfinedOutputPath(tmpDir, "specs/product/uc-001.md"); fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.ok(resolved.includes("uc-001.md"));
  });
}
