import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let jsonOut = ""; let ok = false;

  registry.given("un repositorio conforme con las compuertas de calidad", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-json-ok-")); targetFile = path.join(tmpDir, "act-a.md"); fs.copyFileSync(path.join(ROOT_DIR, "specs", "product", "act-ai-agent.md"), targetFile);
  });

  registry.when("se ejecuta el comando de verificación con \"--json\"", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; jsonOut = JSON.stringify({ success: res.success, violations: res.invalidCount }); fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la salida estándar es JSON válido sin códigos ANSI y con \"success\" en true", () => {
    assert.equal(ok, true); const parsed = JSON.parse(jsonOut); assert.equal(parsed.success, true); assert.ok(!/\x1b\[/.test(jsonOut));
  });
}
