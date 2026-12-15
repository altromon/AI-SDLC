import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { BddStepRegistry, computeLifecycleSneakPaths, parseSafeYamlFrontmatter } from "../../packages/core/src/index.js";

interface LcData {
  states?: Array<{ id: string; terminal?: boolean }>;
  transitions?: Array<{ from: string[]; to: string; trigger: string }>;
}

const ROOT_DIR = path.resolve(__dirname, "../..");

export function registerSteps(registry: BddStepRegistry): void {
  let currentState = "";
  let rejected = false;

  const raw = fs.readFileSync(path.join(ROOT_DIR, "specs/product/lc-080-align-skills-agent-templates-prose-digests-lifecycle.md"), "utf-8");
  const lc = parseSafeYamlFrontmatter(raw).data as unknown as LcData;
  const sneakPaths = computeLifecycleSneakPaths({
    states: lc.states ?? [],
    transitions: lc.transitions ?? [],
  });

  registry.given(/^que el ciclo de vida está en estado "(.+)"$/, ([state]) => {
    currentState = state;
    rejected = false;
  });

  registry.when(/^se aplica el disparador "(.+)"$/, ([trigger]) => {
    const isSneak = sneakPaths.some((p) => p.state === currentState && p.trigger === trigger);
    const hasTransition = (lc.transitions ?? []).some(
      (t) => t.trigger === trigger && t.from.includes(currentState)
    );
    rejected = isSneak && !hasTransition;
  });

  registry.then("la transición es rechazada", () => {
    assert.equal(rejected, true, `Expected sneak-path from ${currentState} to be rejected`);
  });
}
