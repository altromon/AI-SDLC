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
