---
id: TERM-075-POLYGLOT-ANTIBYPASS-GUARD
type: domain-term
title: Polyglot Coding Rules Anti-Bypass and Protected Path Guard
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definition

Deterministic detection of compiler/linter weakening overrides (`[CODING-RULES-BYPASS]`) across all stacks in `VALID_CODING_RULE_STACKS`, symlink-safe traversal skipping `POLYGLOT_EXCLUDED_DIR_SET`, and synchronization of `PROTECTED_BYPASS_PATTERNS` (`[ANTI-PATCH-BYPASS]`) across `progressive-friction.ts`, `guard-branch.cjs`, and `STARTER_GUARD_BRANCH_CJS`.

## Distinguish From

Differs from initial deployment checks (`[CODING-RULES-MISSING]`) by catching subtle weakening overrides in existing configs or `patch`-profile edits to protected paths.

## Usage

Enforced by `collectCodingRulesBypassViolations` and `aisdlc verify friction`.
