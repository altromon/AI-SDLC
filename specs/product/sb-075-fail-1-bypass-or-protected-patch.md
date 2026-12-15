---
id: SB-075-FAIL-1-BYPASS-OR-PROTECTED-PATCH
type: structured-behaviour
title: Block weakened polyglot rules or patch edits on protected paths
status: draft
illustrates:
  - UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-075-POLYGLOT-ANTIBYPASS-LIFECYCLE
  transition: TR-075-BLOCK-BYPASS
given:
  - a weakened compiler or linter config in any supported stack, a symlinked rule file, or a patch modifying specs/privacy/, packages/security/, privacy-policy.yaml, or PROTECTED_CODING_RULES_FILES
when: aisdlc verify friction executes
then:
  - collectCodingRulesBypassViolations emits [CODING-RULES-BYPASS] or verifyProgressiveFriction emits [ANTI-PATCH-BYPASS]
  - aisdlc verify friction fails as BLOCKED
uses-terms:
  - TERM-075-POLYGLOT-ANTIBYPASS-GUARD
---

## Intent

[COVERS: FAIL-1]
Verifies deterministic blocking of polyglot strictness bypasses, symlinked rule files, and `patch`-profile edits to protected paths.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS` and `TR-075-BLOCK-BYPASS`.
