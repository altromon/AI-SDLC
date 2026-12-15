import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import * as os from "node:os";
import { scaffoldGherkinSteps } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let tmpDir = ""; let featPath = ""; let res: ReturnType<typeof scaffoldGherkinSteps> | null = null;

  registry.given("un repositorio y entorno conformes para UC-076-GHERKIN-RESOLVER-MCP-PARITY", () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sb-gherkin-ok-")); fs.mkdirSync(path.join(tmpDir, "tests", "features"), { recursive: true }); featPath = path.join(tmpDir, "tests", "features", "sample.feature"); fs.writeFileSync(featPath, "Feature: Sample\n  Scenario: Nominal\n    Given a valid input\n    When executed\n    Then it passes\n", "utf8");
  });

  registry.when("se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con entradas y artefactos conformes", async () => {
    res = scaffoldGherkinSteps({ rootDir: tmpDir, featurePath: featPath, lang: "ts", fallback: true, execFn: () => ({ status: 0, stdout: "", stderr: "" }) }); fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.ok(res); assert.equal(res.success, true);
  });
}
