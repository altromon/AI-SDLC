---
id: SPEC-CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER
type: delivery-spec
change-id: CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER
profile: patch
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER"
  - "@patch"
  - "@automated"
citations:
  - id: UC-066-CONTEXT-BUDGET-AND-RULES-CONSISTENCY
    digest: sha256:4a972ede58a9e5116f593633e7d2e0842658887d9bf9bd2930b2063a58e9607e
    comment: Citación de use-case (Regla de presupuesto de contexto cross-IDE y consistencia de reglas y skills)
verification:
  method: automated-test
  command: pnpm test
---

# Delivery Specification (Fast Patch): CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER

## 1. Patch Scope and Justification
`.agent/rules/ai-sdlc.md` (and its template `STARTER_ANTIGRAVITY_RULES` in `packages/core/src/init/agent-templates.ts`) already contains `## 6. Context Budget Rule (MCP-First)` mentioning `query_code_graph`, but lacks YAML frontmatter with `trigger: always_on`, so Antigravity does not inject it unconditionally into `<user_rules>`. Adding `description` and `trigger: always_on` YAML frontmatter to both `.agent/rules/ai-sdlc.md` and `STARTER_ANTIGRAVITY_RULES` ensures always-on injection in this repository and in all projects scaffolded or synced via `aisdlc init` / `aisdlc sync`.

## 2. Acceptance and Correction Criteria (BDD Gherkin)

```gherkin
@CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER @patch @automated
Feature: Patch CHG-093-ANTIGRAVITY-RULES-ALWAYS-ON-FRONTMATTER - Add trigger: always_on YAML frontmatter to Antigravity ai-sdlc.md and STARTER_ANTIGRAVITY_RULES
  Scenario: Defect fix verification
    Given the system exhibits the defect identified in "Add trigger: always_on YAML frontmatter to Antigravity ai-sdlc.md and STARTER_ANTIGRAVITY_RULES"
    When the patch fix is applied
    Then the anomalous behavior is resolved and verification passes
```

## 3. Automated Verification
- **Command**: `pnpm test`
- **Criteria**: All unit and regression tests must pass.
