import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { scaffoldGherkinSteps } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let featPath = ""; let res: ReturnType<typeof scaffoldGherkinSteps> | null = null;

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-076-GHERKIN-RESOLVER-MCP-PARITY", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-gherkin-fail-")); featPath = path.join(tmpDir, "missing.feature");
  });

  registry.when("se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con una precondición incumplida o violación determinista", async () => {
    res = scaffoldGherkinSteps({ rootDir: tmpDir, featurePath: featPath, lang: "ts", fallback: true, execFn: () => ({ status: 0, stdout: "", stderr: "" }) }); fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.ok(res); assert.equal(res.success, false);
  });
}
