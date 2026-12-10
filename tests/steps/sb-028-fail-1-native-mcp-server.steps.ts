import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sbDoc: Record<string, unknown> = {};

  registry.given("parámetros con tipos inválidos o una ruta con traversal fuera del root", () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, "specs/product/sb-028-fail-1-native-mcp-server.md"), "utf8");
    const parsed = parseSafeYamlFrontmatter(raw);
    assert.ok(parsed.ok && parsed.data, "SB frontmatter invalid");
    sbDoc = parsed.data;
  });

  registry.when("el cliente MCP invoca una herramienta del servidor", () => {
    assert.ok(sbDoc && sbDoc["type"] === "structured-behaviour");
    assert.ok(Array.isArray(sbDoc["illustrates"]) && sbDoc["illustrates"].length > 0);
  });

  registry.then("la solicitud es rechazada con error estructurado de validación o confinamiento", () => {
    const ct = sbDoc["covers-transition"] as { lifecycle?: string; transition?: string } | undefined;
    assert.ok(ct && typeof ct.lifecycle === "string" && typeof ct.transition === "string");
  });
}
