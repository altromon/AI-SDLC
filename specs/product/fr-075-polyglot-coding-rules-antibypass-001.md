---
id: FR-075-POLYGLOT-CODING-RULES-ANTIBYPASS-001
type: functional-requirement
title: polyglot-coding-rules-antibypass
status: draft
derived-from:
  - UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-075-NOMINAL-ANTIBYPASS-COMPLIANT
  - scenario-ref: SB-075-FAIL-1-BYPASS-OR-PROTECTED-PATCH
uses-terms:
  - TERM-075-POLYGLOT-ANTIBYPASS-GUARD
---

## Requirement
1. `collectCodingRulesBypassViolations` in `packages/core/src/verifiers/coding-rules-bypass.ts` MUST enforce deterministic `[CODING-RULES-BYPASS]` rules across all `VALID_CODING_RULE_STACKS` (`dotnet`, `typescript`, `javascript`, `angular`, `python`, `java`, `kotlin`, `rust`, `go`, `c`, `cpp`) and reject symlinked `PROTECTED_CODING_RULES_FILES`.
2. `walkFiles` MUST skip `entry.isSymbolicLink()` and reuse `POLYGLOT_EXCLUDED_DIR_SET`.
3. `PROTECTED_BYPASS_PATTERNS` in `packages/core/src/verifiers/progressive-friction.ts` MUST stay synchronized with `scripts/guard-branch.cjs` and `STARTER_GUARD_BRANCH_CJS`, blocking `patch` edits on `specs/privacy/`, `packages/security/`, `privacy-policy.ya?ml`, and `PROTECTED_CODING_RULES_FILES` with `[ANTI-PATCH-BYPASS]`.

## Rationale
Prevents silent disabling of strict compiler/linter checks or bypassing security/privacy governance under `patch` profiles.
