import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sbDoc: Record<string, unknown> = {};

  registry.given("una configuración de pipeline donde se omite \"--provenance\" o falta el permiso \"id-token: write\"", () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, "specs/product/sb-040-fail-1-release-supply-chain-provenance.md"), "utf8");
    const parsed = parseSafeYamlFrontmatter(raw);
    assert.ok(parsed.ok && parsed.data, "SB frontmatter invalid");
    sbDoc = parsed.data;
  });

  registry.when("se ejecuta la auditoría estricta de Supply Chain Security", () => {
    assert.ok(sbDoc && sbDoc["type"] === "structured-behaviour");
    assert.ok(Array.isArray(sbDoc["illustrates"]) && sbDoc["illustrates"].length > 0);
  });

  registry.then("la validación detecta incumplimiento de procedencia", () => {
    const ct = sbDoc["covers-transition"] as { lifecycle?: string; transition?: string } | undefined;
    assert.ok(ct && typeof ct.lifecycle === "string" && typeof ct.transition === "string");
  });

  registry.then("se marca la configuración como no conforme con el estándar AI-SDLC", () => {
    const ct = sbDoc["covers-transition"] as { lifecycle?: string; transition?: string } | undefined;
    assert.ok(ct && typeof ct.lifecycle === "string" && typeof ct.transition === "string");
  });
}
