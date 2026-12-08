---
id: BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
type: business-rule
title: Deterministic Gherkin Compilation, Zero-Undefined Step Gate, and Fresh Verification Evidence Contract
status: draft
applies-to:
  - BC-AI-SDLC-GOVERNANCE
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
  - TERM-084-SNEAK-PATH
---

## Rule

All executable BDD specifications and verification evidence in AI-SDLC MUST satisfy three deterministic invariants:
1. **Byte-for-Byte Deterministic SB/LC Compilation**: `aisdlc gherkin extract` MUST compile `.feature` files deterministically from `SB-*` artifacts (declaring `# language: en` or `# language: es`) and emit one `@LC-* @invalid @sneak-path` `Scenario Outline` per active `LC-*` artifact containing the exact sorted Cartesian complement `(non-terminal states × triggers) \ transitions`. Re-running compilation on identical inputs across Windows and POSIX MUST produce byte-identical output.
2. **Zero Undefined, Ambiguous, or Pending Steps (`AISDLC005`)**: `aisdlc verify gherkin` MUST block with diagnostic `AISDLC005` and exit code `1` whenever any compiled or extracted `.feature` step is `undefined`, `ambiguous`, or `pending` across any of the 5 polyglot scaffolding languages (`typescript`, `python`, `go`, `rust`, `csharp`).
3. **Mandatory Fresh Verification Evidence (`AISDLC006`, `PRODUCT080`–`PRODUCT081`)**: `bdd-runner.ts` MUST emit `reports/verification-evidence.json` conforming to `pdac-verification-evidence/v1alpha1` with raw-LF SHA-256 citation digests, and `verify testing` MUST block with `AISDLC006` (and `PRODUCT080`–`PRODUCT081` on schema/target/duplicate-id violations) whenever the evidence file is missing, malformed, or contains any `stale` digest.

## Rationale

Literal copy-paste of free-form Gherkin blocks, silent acceptance of pending/undefined steps, and unverified or stale BDD reports allow specifications and executable tests to diverge silently. Compiling `.feature` files directly from structured `SB-*`/`LC-*` models, enforcing `AISDLC005` across all supported languages, and binding `verify testing` to cryptographically fresh `pdac-verification-evidence/v1alpha1` records closes the gap between product models and CI execution.
