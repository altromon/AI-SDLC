---
description: Directives for deterministic Gherkin extraction, polyglot step scaffolding, E2E/UI coverage, and Zero-Mock integration
trigger: model_decision
---

# Deterministic BDD & Testing Directives

Canonical Reference: [`process/09_agent_protocols.md`](process/09_agent_protocols.md).

1. **Deterministic Gherkin Engine (`SB-*` / `LC-*`)**: NEVER hand-author `tests/features/*.feature` or boilerplate step skeletons. Author behaviour scenarios in `SB-*` / `LC-*` (plus `SEC-REQ-*` / `PRIV-REQ-*` — never fenced Gherkin in `FR-*`) and run `npx aisdlc gherkin extract` + `npx aisdlc pdac recite` + `npx aisdlc gherkin scaffold <feature> [--lang <ts|py|go|rs|cs>] --fallback`.
2. **Reverse Traceability & Evidence**: Cite `FR-*`, `SB-*`, `LC-*`, `SEC-REQ-*`, or `PRIV-REQ-*` IDs in test file headers and record passing runs in `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`).
3. **Mandatory E2E/UI & Per-Interactive-Element Coverage**: Always use the agreed project technology (e.g. Playwright or FlatUI) to cover Happy Path, Sad Path, and Boundary Values for every interactive UI element, verifying real UI-to-Backend wiring (Zero-Mock).
4. **Verification**: Run `npx aisdlc verify gherkin` (or `--features-only` during pre-code declarative Checkpoint 1), `npx aisdlc verify testing`, and `pnpm test` before completing any task.
5. **Single-Runtime QA Discipline**: Never introduce a secondary test runtime or secondary test language; adhere strictly to the project's primary runtime unless an `ADR-*` explicitly approves a polyglot test setup.
6. **Non-Overlapping QA/Dev Test Ownership & Parameterized Matrices**: `agent-qa-engineer` owns BDD `.feature`/step definitions and contract/E2E suites; `agent-developer` owns per-function unit tests (`require_function_unit_tests: true`). Consolidate repetitive test cases into parameterized matrices (`it.each`, `test.each`, `pytest.mark.parametrize`, `[Theory]`).
