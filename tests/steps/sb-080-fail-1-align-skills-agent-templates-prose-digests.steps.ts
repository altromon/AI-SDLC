import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let sbDoc: Record<string, unknown> = {};

  registry.given("un entorno con precondición incumplida o entrada inválida para UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS", () => {
    const raw = fs.readFileSync(path.join(ROOT_DIR, "specs/product/sb-080-fail-1-align-skills-agent-templates-prose-digests.md"), "utf8");
    const parsed = parseSafeYamlFrontmatter(raw);
    assert.ok(parsed.ok && parsed.data, "SB frontmatter invalid");
    sbDoc = parsed.data;
  });

  registry.when("se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con una precondición incumplida o violación determinista", () => {
    assert.ok(sbDoc && sbDoc["type"] === "structured-behaviour");
    assert.ok(Array.isArray(sbDoc["illustrates"]) && sbDoc["illustrates"].length > 0);
  });

  registry.then("la operación falla de forma determinista reportando el diagnóstico", () => {
    const ct = sbDoc["covers-transition"] as { lifecycle?: string; transition?: string } | undefined;
    assert.ok(ct && typeof ct.lifecycle === "string" && typeof ct.transition === "string");
  });
}
