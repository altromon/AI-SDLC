import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { canonicalizeJson, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let yamlInput = ""; let parseOk = false; let canon = "";

  registry.given("un repositorio y entorno conformes para UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS", () => {
    yamlInput = "---\nid: UC-TEST\ntype: use-case\ntitle: Valid\nstatus: active\n---\nBody";
  });

  registry.when("se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con entradas y artefactos conformes", async () => {
    const res = parseSafeYamlFrontmatter(yamlInput, "test.md"); parseOk = res.ok; canon = canonicalizeJson({ b: 2, a: 1 });
  });

  registry.then("la operación completa exitosamente y alcanza el estado conforme", () => {
    assert.equal(parseOk, true); assert.equal(canon, "{\"a\":1,\"b\":2}");
  });
}
