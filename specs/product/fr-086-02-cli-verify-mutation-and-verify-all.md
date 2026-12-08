---
id: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
type: functional-requirement
title: CLI Command aisdlc verify mutation and verify all Gate Integration
status: draft
derived-from:
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
verification:
  - scenario-ref: SB-086-NOMINAL-MUTATION-GATE-PASS-AND-BASELINE
  - scenario-ref: SB-086-FAIL-1-MUTATION-SCORE-REGRESSION-AISDLC007
  - scenario-ref: SB-086-FAIL-2-MISSING-OR-INVALID-MUTATION-REPORT
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-086-INCREMENTAL-MUTATION-CACHE
---


## Requirement

1. **Dedicated CLI Subcommand (`aisdlc verify mutation`)**:
   - `@aisdlc/cli` MUST expose `aisdlc verify mutation` executing gate `AISDLC007` and supporting the options `--incremental`, `--update-baseline`, `--report <path>`, `--mutate <glob>`, `--baseline <path>`, `--ratchet`, `--json`, and `--format`.
   - When `--report <path>` is provided, the command MUST evaluate the specified Stryker JSON report directly without re-running Stryker; otherwise it MUST invoke Stryker with the workspace configuration (forwarding `--incremental` and `--mutate <glob>` when specified) and evaluate the resulting report.
   - The command MUST support machine-readable output (`--json` / `--format`) and exit with code `0` on `GATE-PASSED` and non-zero on `GATE-BLOCKED`.
2. **Integrated `aisdlc verify all` Evaluation**:
   - `aisdlc verify all` MUST include gate `AISDLC007` when a Stryker mutation report already exists at the configured report path or when the user explicitly passes `--with-mutation`.
   - When neither a mutation report exists nor `--with-mutation` is passed, `aisdlc verify all` MUST skip executing Stryker so local verification stays fast while reporting the skipped status clearly.

## Rationale

Providing both a focused `aisdlc verify mutation` command with full CLI flags and smart conditional integration into `aisdlc verify all` balances strict CI enforcement with fast local developer iteration.
