import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { scaffoldGherkinSteps } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let featPath = ""; let res: ReturnType<typeof scaffoldGherkinSteps> | null = null;

  registry.given("un entorno con violación determinista para FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-gherkin-fail-")); featPath = path.join(tmpDir, "missing.feature");
  });

  registry.when("se valida FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001 con entradas inválidas", async () => {
    res = scaffoldGherkinSteps({ rootDir: tmpDir, featurePath: featPath, lang: "ts", fallback: true, execFn: () => ({ status: 0, stdout: "", stderr: "" }) }); fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la validación de FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001 falla de forma determinista", () => {
    assert.ok(res); assert.equal(res.success, false);
  });
}
