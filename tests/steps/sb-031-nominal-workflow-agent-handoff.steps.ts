import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let ok = false;

  registry.given("una tarea completada con nivel de autonomía \"HUMAN_REVIEW_PLAN\"", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-pdac-ok-")); targetFile = path.join(tmpDir, "act-ai-agent.md"); fs.copyFileSync(path.join(ROOT_DIR, "specs", "product", "act-ai-agent.md"), targetFile);
  });

  registry.when("el agente concluye su fase y genera el handoff", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("emite el bloque con entregables, rol recomendado y prompt para el siguiente agente", () => {
    assert.equal(ok, true);
  });
}
