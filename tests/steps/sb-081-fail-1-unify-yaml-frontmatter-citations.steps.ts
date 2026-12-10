import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry } from "../../packages/core/src/index.js";
import { canonicalizeJson, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let yamlInput = ""; let parseOk = false; let canon = "";

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS", () => {
    yamlInput = "---\nid: UC-TEST\nanchor: &a val\nalias: *a\n---\n";
  });

  registry.when("se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con una precondición incumplida o violación determinista", async () => {
    const res = parseSafeYamlFrontmatter(yamlInput, "test.md"); parseOk = res.ok; canon = canonicalizeJson({ b: 2, a: 1 });
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    assert.equal(parseOk, false); assert.equal(canon, "{\"a\":1,\"b\":2}");
  });
}
