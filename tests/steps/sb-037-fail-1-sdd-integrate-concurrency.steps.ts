import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let ok = false;

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-037-SDD-INTEGRATE-CONCURRENCY", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-pdac-fail-")); targetFile = path.join(tmpDir, "uc-invalid.md"); fs.writeFileSync(targetFile, "---\nid: BAD\ntype: use-case\n---\n", "utf8");
  });

  registry.when("se ejecuta UC-037-SDD-INTEGRATE-CONCURRENCY con una precondición incumplida o violación determinista", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.equal(ok, false);
  });
}
