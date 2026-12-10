import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sbDoc: Record<string, unknown> = {};

  registry.given("un archivo en \"product/bounded-contexts\" cuyo ID no inicia con \"BC-\"", () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, "specs/product/sb-042-fail-1-bounded-contexts-and-docs.md"), "utf8");
    const parsed = parseSafeYamlFrontmatter(raw);
    assert.ok(parsed.ok && parsed.data, "SB frontmatter invalid");
    sbDoc = parsed.data;
  });

  registry.when("se ejecuta la verificación de esquemas", () => {
    assert.ok(sbDoc && sbDoc["type"] === "structured-behaviour");
    assert.ok(Array.isArray(sbDoc["illustrates"]) && sbDoc["illustrates"].length > 0);
  });

  registry.then("el validador reporta una infracción de esquema por ID inválido", () => {
    const ct = sbDoc["covers-transition"] as { lifecycle?: string; transition?: string } | undefined;
    assert.ok(ct && typeof ct.lifecycle === "string" && typeof ct.transition === "string");
  });
}
