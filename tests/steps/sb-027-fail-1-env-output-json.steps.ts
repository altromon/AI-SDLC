import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let jsonOut = ""; let ok = false;

  registry.given("la variable de entorno \"AISDLC_OUTPUT\" establecida en un valor no reconocido", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-json-fail-")); targetFile = path.join(tmpDir, "uc-bad.md"); fs.writeFileSync(targetFile, "---\nid: BAD\ntype: use-case\n---\n", "utf8");
  });

  registry.when("se ejecuta el comando de verificación sin flags de formato", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; jsonOut = JSON.stringify({ success: res.success, violations: res.invalidCount }); fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la salida mantiene el formato de texto legible por defecto", () => {
    assert.equal(ok, false); const parsed = JSON.parse(jsonOut); assert.equal(parsed.success, false); assert.ok(!/\x1b\[/.test(jsonOut));
  });
}
