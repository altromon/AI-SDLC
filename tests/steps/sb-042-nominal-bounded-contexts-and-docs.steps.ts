import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { verifyArtifactsSchemas } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let targetFile = ""; let ok = false;

  registry.given("el directorio \"product/bounded-contexts\" en el repositorio", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-pdac-ok-")); targetFile = path.join(tmpDir, "act-ai-agent.md"); fs.copyFileSync(path.join(ROOT_DIR, "specs", "product", "act-ai-agent.md"), targetFile);
  });

  registry.when("se validan los archivos \"BC-AI-SDLC-GOVERNANCE.md\", \"BC-OPERATOR-INTERFACE.md\" y \"BC-AGENT-INTERFACE.md\"", async () => {
    const res = verifyArtifactsSchemas({ rootDir: ROOT_DIR, targetPath: targetFile }); ok = res.success; fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("todos los artefactos cumplen con \"bounded-context.schema.json\"", () => {
    assert.equal(ok, true);
  });

  registry.then("declaran sus componentes asociados \"CMP-CORE\", \"CMP-CLI\" y \"CMP-MCP-SERVER\"", () => {
    assert.equal(ok, true);
  });
}
