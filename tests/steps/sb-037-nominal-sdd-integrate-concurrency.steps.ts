import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let ok = false;

  registry.given("un repositorio y entorno conformes para UC-037-SDD-INTEGRATE-CONCURRENCY", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-pdac-ok-")); targetFile = path.join(tmpDir, "act-ai-agent.md"); fs.copyFileSync(path.join(ROOT_DIR, "specs", "product", "act-ai-agent.md"), targetFile);
  });

  registry.when("se ejecuta UC-037-SDD-INTEGRATE-CONCURRENCY con entradas y artefactos conformes", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(ok, true);
  });
}
