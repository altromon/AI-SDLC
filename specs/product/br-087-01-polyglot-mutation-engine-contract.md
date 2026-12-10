---
id: BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
type: business-rule
title: Polyglot Mutation Engine Selection, Per-Engine Ratchet, Fail-Closed, and Backward Compatibility Contract
status: draft
applies-to:
  - BC-AI-SDLC-GOVERNANCE
uses-terms:
  - TERM-087-MUTATION-ENGINE
  - TERM-087-PER-ENGINE-MUTATION-BASELINE
  - TERM-086-MUTATION-SCORE-BASELINE
---


## Rule

Gate `AISDLC007` (Mutation Testing) MUST enforce five non-negotiable invariants across all supported `TERM-087-MUTATION-ENGINE` ids (`stryker-js`, `stryker-net`, `pitest`, `mutmut`, `cargo-mutants`, `gremlins`):
1. **Engine Selection**: When `--engine <id>` is supplied, only that engine is evaluated; otherwise every engine whose stack is auto-detected in the workspace is evaluated.
2. **Per-Engine Ratchet**: Each evaluated engine is compared only against its own `TERM-087-PER-ENGINE-MUTATION-BASELINE` and against `min_mutation_score`; the gate blocks if ANY evaluated engine falls strictly below either threshold. Scores of different engines MUST NOT be aggregated to compensate for one another.
3. **Fail-Closed Execution**: A selected engine whose tool is not installed, or whose report is missing, unreadable, malformed, or out of range, MUST block the gate with an `AISDLC007` diagnostic naming the engine and a remediation; it MUST never be silently skipped or treated as passing.
4. **Deterministic Normalization**: The same native engine report MUST always normalize to the same mutation report summary (counts and score), independently of host, locale, or file ordering.
5. **Backward Compatibility**: An existing CHG-086 top-level `mutation` block (`TERM-086-MUTATION-SCORE-BASELINE`) MUST keep working as the `stryker-js` baseline, and Stryker-only workspaces MUST observe unchanged CHG-086 behaviour.

## Rationale

Polyglot repositories need mutation enforcement for every stack without letting a strong stack mask a decaying one; silent skips on missing tools or unparseable reports would turn the blocking gate into a false pass, and breaking the CHG-086 baseline format would invalidate existing ratchets.
