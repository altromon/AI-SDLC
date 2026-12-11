---
id: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
type: functional-requirement
title: Deterministic Engine Report Normalizers and Per-Engine Mutation Ratchet for Gate AISDLC007
status: draft
derived-from:
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
verification:
  - scenario-ref: SB-087-NOMINAL-ENGINE-REPORT-NORMALIZATION
  - scenario-ref: SB-087-NOMINAL-MULTI-ENGINE-PER-ENGINE-RATCHET
  - scenario-ref: SB-087-NOMINAL-LEGACY-MUTATION-BASELINE-COMPAT
  - scenario-ref: SB-087-FAIL-1-PER-ENGINE-REGRESSION
  - scenario-ref: SB-087-FAIL-3-MALFORMED-ENGINE-REPORT
uses-terms:
  - TERM-087-MUTATION-ENGINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
  - TERM-086-MUTATION-SCORE-BASELINE
---


## Requirement

1. **Engine Report Normalizers**:
   - `@aisdlc/core` MUST provide one deterministic normalizer per `TERM-087-MUTATION-ENGINE` converting its native report into the existing mutation report summary (score, killed, survived, timeout, no coverage, compile error, ignored, total mutants): Mutation Testing Elements JSON for `stryker-js` and `stryker-net`, `mutations.xml` for `pitest`, JSON/CLI results for `mutmut`, `outcomes.json` for `cargo-mutants`, and JSON for `gremlins`.
   - A missing, unreadable, malformed, structurally unrecognized, or out-of-range report (negative counts, score outside `[0, 100]`) MUST block `AISDLC007` with a diagnostic naming the engine and report path.
2. **Per-Engine Ratchet**:
   - `@aisdlc/core` MUST compare each evaluated engine only against its own `TERM-087-PER-ENGINE-MUTATION-BASELINE` (`mutation.engines.<engine>` in `quality-baseline.json`) and against `min_mutation_score`, and MUST block `AISDLC007` when any engine is strictly below either threshold, reporting engine, score, threshold, and delta.
   - When `--update-baseline` is requested and the gate passes, `@aisdlc/core` MUST persist each evaluated engine under `mutation.engines.<engine>` while preserving AST violations, top-level metadata, and baselines of non-evaluated engines.
3. **Backward Compatibility**:
   - When no `mutation.engines.stryker-js` entry exists, the legacy CHG-086 top-level `mutation` block (`TERM-086-MUTATION-SCORE-BASELINE`) MUST be used as the `stryker-js` baseline, and Stryker-only workspaces MUST keep CHG-086 verdicts and output fields unchanged.

## Rationale

Normalizing every engine into the existing summary reuses the CHG-086 ratchet unchanged, while per-engine baselines prevent a strong stack from masking a decaying one in polyglot repositories.
