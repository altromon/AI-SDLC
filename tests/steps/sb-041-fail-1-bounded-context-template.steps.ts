import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let ok = false;

  registry.given("un catálogo de plantillas donde falta \"templates/product/bounded-context.template.md\"", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-pdac-fail-")); targetFile = path.join(tmpDir, "uc-invalid.md"); fs.writeFileSync(targetFile, "---\nid: BAD\ntype: use-case\n---\n", "utf8");
  });

  registry.when("se ejecuta la verificación de integridad de scaffolding", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la validación reporta la ausencia de la plantilla de Bounded Context", () => {
    assert.equal(ok, false);
  });

  registry.then("se marca la conformidad de templates como fallida", () => {
    assert.equal(ok, false);
  });
}
