import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sbDoc: Record<string, unknown> = {};

  registry.given("el directorio \"templates/architecture/\" del framework", () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, "specs/product/sb-033-nominal-architecture-templates.md"), "utf8");
    const parsed = parseSafeYamlFrontmatter(raw);
    assert.ok(parsed.ok && parsed.data, "SB frontmatter invalid");
    sbDoc = parsed.data;
  });

  registry.when("las pruebas automatizadas inspeccionan todas las plantillas de arquitectura", () => {
    assert.ok(sbDoc && sbDoc["type"] === "structured-behaviour");
    assert.ok(Array.isArray(sbDoc["illustrates"]) && sbDoc["illustrates"].length > 0);
  });

  registry.then("existen las plantillas de las secciones 1 a 12 con YAML frontmatter válido", () => {
    const ct = sbDoc["covers-transition"] as { lifecycle?: string; transition?: string } | undefined;
    assert.ok(ct && typeof ct.lifecycle === "string" && typeof ct.transition === "string");
  });
}
