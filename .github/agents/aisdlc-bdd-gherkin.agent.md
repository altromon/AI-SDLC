---
name: aisdlc-bdd-gherkin
description: Extract canonical .feature files from Markdown specifications (aisdlc gherkin extract), scaffold failing RED step definitions across TypeScript, Python, Go, Rust, and C# (aisdlc gherkin scaffold), and enforce deterministic BDD synchronization (aisdlc verify gherkin).
---

# aisdlc-bdd-gherkin (Deterministic BDD & Polyglot Gherkin Scaffolding Playbook)

Canonical Reference: [`process/06_spec_driven_development.md`](../../process/06_spec_driven_development.md) and [`process/10_quality_management_and_release_gates.md`](../../process/10_quality_management_and_release_gates.md).

## Purpose & Trigger
Use this skill whenever **authoring BDD acceptance criteria, extracting `.feature` files, or scaffolding RED step definitions** in TypeScript, Python, Go, Rust, or C#.

## End-to-End Execution Playbook

### Step 1: Author Gherkin Inside `SB-*` / `LC-*` (and Security/Privacy) Markdown Specs
1. Never create or edit `tests/features/*.feature` files manually.
2. Author structured behaviour scenarios in `SB-*` (`structured-behaviour`) and lifecycle transitions in `LC-*` (`domain-lifecycle`) under `specs/product/` (plus ```gherkin blocks in `SEC-REQ-*`, `PRIV-REQ-*`, or `specs/changes/active/<chg-id>/spec.md` — never embed fenced Gherkin in `FR-*`), using tags `@<ID> @automated @regression` and `@nominal`, `@boundary`, `@invalid` scenarios.

### Step 2: Deterministic Extraction & Polyglot Step Scaffolding
1. Run `npx aisdlc gherkin extract --all` (or `npx aisdlc check --fix`) and `npx aisdlc pdac recite` to compile `tests/features/*.feature` deterministically.
2. Scaffold failing RED step definitions in `tests/steps/` via:
   `npx aisdlc gherkin scaffold <feature-file> [--lang <ts|py|go|rs|cs>] --fallback`
   (`--lang` is optional and auto-inferred; omit `--fallback` when the native BDD generator is installed).
3. Implement real failing assertions inside the scaffolded step files and emit `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`).

### Step 3: Synchronization Gate
1. Run `npx aisdlc verify gherkin` (or `npx aisdlc verify gherkin --features-only` for pre-code declarative Checkpoint 1) and `npx aisdlc verify testing` to confirm 100% Markdown-to-`.feature` parity, `reports/verification-evidence.json` freshness, and scenario coverage.
# Deterministic Polyglot Gherkin Matrix

## Supported Step Scaffolding Targets (`--lang`)
- `ts`: TypeScript (Vitest / Cucumber)
- `py`: Python (pytest-bdd / behave)
- `go`: Go (godog)
- `rs`: Rust (cucumber-rs)
- `cs`: C# / .NET (Reqnroll / SpecFlow)

## Mandatory Commands (PDaC v0.3 `SB-*` / `LC-*`)
1. Author scenarios in `SB-*` (`structured-behaviour`) / `LC-*` (`domain-lifecycle`) specs (never embed fenced Gherkin in `FR-*`).
2. Extract: `npx aisdlc gherkin extract --all` and `npx aisdlc pdac recite`
3. Scaffold RED steps: `npx aisdlc gherkin scaffold <feature-file> [--lang <ts|py|go|rs|cs>] --fallback` (optional `--lang`; auto-inferred when omitted)
4. Verify sync & evidence: `npx aisdlc verify gherkin` (or `npx aisdlc verify gherkin --features-only` for pre-code declarative Checkpoint 1) and emit `reports/verification-evidence.json` (`pdac-verification-evidence/v1alpha1`).

