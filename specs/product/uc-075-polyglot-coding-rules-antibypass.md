---
id: UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS
type: use-case
title: Polyglot Coding Rules Anti-Bypass Detection and Protected Path Alignment in Verify Friction
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-075-POLYGLOT-ANTIBYPASS-GUARD
---

# UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS: Polyglot Coding Rules Anti-Bypass Detection and Protected Path Alignment

## Summary
As an ACT-HUMAN-ENGINEER
I want `collectCodingRulesBypassViolations` to detect weakening or bypasses of strict coding rules across all `VALID_CODING_RULE_STACKS`, skip symlinks and `POLYGLOT_EXCLUDED_DIR_SET`, and synchronize `PROTECTED_BYPASS_PATTERNS` with `guard-branch.cjs` and `PROTECTED_CODING_RULES_FILES`
To ensure neither AI agents nor developers can silently disable strictness or modify protected paths under a `patch` profile.

## Preconditions
- `[PRE-1]` The repository has one or more active coding-rules stacks from `VALID_CODING_RULE_STACKS` evaluated by `aisdlc verify friction` and `collectCodingRulesBypassViolations`.

## Main Flow
1. The user or agent executes `aisdlc verify friction` (`WORKSPACE-TRAVERSING`).
2. `walkFiles` traverses the workspace while skipping symbolic links (`entry.isSymbolicLink()`) and directories in `POLYGLOT_EXCLUDED_DIR_SET` (`WORKSPACE-TRAVERSING -> ANTIBYPASS-EVALUATING`).
3. `collectCodingRulesBypassViolations` evaluates all active stacks and `verifyProgressiveFriction` checks `patch` paths against synchronized `PROTECTED_BYPASS_PATTERNS` and `PROTECTED_CODING_RULES_FILES`, passing with zero violations (`ANTIBYPASS-EVALUATING -> ANTIBYPASS-COMPLIANT`).

## Failure Conditions
- `[FAIL-1 -> PRE-1]` If any stack configuration weakens strict rules, a required rule file is a symlink, or a `patch` modifies a protected path (`specs/privacy/`, `packages/security/`, `privacy-policy.ya?ml`, `PROTECTED_CODING_RULES_FILES`), verification emits `[CODING-RULES-BYPASS]` or `[ANTI-PATCH-BYPASS]` and fails (`BYPASS-OR-PATCH-BLOCKED`).

## Non-Functional Constraints
- **Deterministic Offline & Guardrail Parity**: Zero network calls, symlink-safe traversal, and full parity between `progressive-friction.ts`, `guard-branch.cjs`, and `STARTER_GUARD_BRANCH_CJS`.
