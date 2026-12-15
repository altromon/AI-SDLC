---
id: SB-075-NOMINAL-ANTIBYPASS-COMPLIANT
type: structured-behaviour
title: Compliant polyglot strict rules and non-protected patch pass verify friction
status: draft
illustrates:
  - UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-075-POLYGLOT-ANTIBYPASS-LIFECYCLE
  transition: TR-075-PASS-ANTIBYPASS
given:
  - a repository with active strict coding rules across supported stacks in VALID_CODING_RULE_STACKS
  - symlinks or excluded directories in POLYGLOT_EXCLUDED_DIR_SET and a patch touching only non-protected files
when: aisdlc verify friction executes collectCodingRulesBypassViolations and progressive friction checks
then:
  - walkFiles skips symlinks and excluded directories without errors
  - zero [CODING-RULES-BYPASS] or [ANTI-PATCH-BYPASS] violations are emitted and verification passes as COMPLIANT
uses-terms:
  - TERM-075-POLYGLOT-ANTIBYPASS-GUARD
---

## Intent

[COVERS: NOMINAL]
Verifies safe traversal, intact polyglot strictness preservation, and compliant `patch` verification on non-protected paths.

## Boundaries

Covers `TR-075-PASS-ANTIBYPASS` (`ANTIBYPASS-EVALUATING -> ANTIBYPASS-COMPLIANT`) and `FR-075-POLYGLOT-CODING-RULES-ANTIBYPASS-001`.
