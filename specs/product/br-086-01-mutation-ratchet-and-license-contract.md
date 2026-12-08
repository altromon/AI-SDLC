---
id: BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
type: business-rule
title: Blocking Mutation Score Ratchet, Baseline Preservation, Fast Local Verify-All, and License Compliance Contract
status: draft
applies-to:
  - BC-AI-SDLC-GOVERNANCE
uses-terms:
  - TERM-086-MUTATION-SCORE-BASELINE
  - TERM-086-INCREMENTAL-MUTATION-CACHE
---


## Rule

Gate `AISDLC007` (Mutation Testing) MUST enforce four non-negotiable governance invariants:
1. **Strict Ratchet Enforcement**: When `ratchet_mode: true` is active in `quality-policy.yaml` (or `--ratchet` is supplied), any mutation score strictly below the registered `TERM-086-MUTATION-SCORE-BASELINE` MUST block gate `AISDLC007` with a non-zero exit status and clear diagnostic output.
2. **Non-Destructive Baseline Persistence**: Storing or updating `TERM-086-MUTATION-SCORE-BASELINE` inside `quality-baseline.json` MUST preserve all existing AST violation entries, counts, and metadata without data loss.
3. **Fast Local `verify all` Integration**: `aisdlc verify all` MUST evaluate `AISDLC007` whenever a Stryker mutation report is present on disk or `--with-mutation` is explicitly passed, and MUST NOT force a slow Stryker execution during default local `verify all` runs when no report exists.
4. **Transitive License & CI Cache Governance**: All Stryker packages (`@stryker-mutator/core`, `@stryker-mutator/vitest-runner`) and their transitive dependencies MUST pass `aisdlc verify licenses` against `license-policy.yaml` with updated `THIRD_PARTY_NOTICES.md`, while `.github/workflows/ci.yml` MUST use `--incremental` with `TERM-086-INCREMENTAL-MUTATION-CACHE` on PRs and full runs on `main` and `release/*`.

## Rationale

Without a blocking ratchet, weak tests can satisfy line-coverage targets while letting real logic bugs survive; without preserving existing AST violations, baseline updates would silently erase static quality debt tracking; and without incremental PR caching and opt-in local execution, mutation testing would slow down developer workflows.
