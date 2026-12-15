---
id: LC-075-POLYGLOT-ANTIBYPASS-LIFECYCLE
type: domain-lifecycle
title: Polyglot Coding Rules Anti-Bypass and Friction Guard Lifecycle
status: draft
subject: TERM-075-POLYGLOT-ANTIBYPASS-GUARD
states:
  - id: WORKSPACE-TRAVERSING
    title: Traversing Non-Symlink Workspace Files Outside Excluded Dirs
    initial: true
  - id: ANTIBYPASS-EVALUATING
    title: Evaluating Polyglot Bypass Rules and Patch Protected Paths
  - id: ANTIBYPASS-COMPLIANT
    title: Strict Coding Rules and Protected Paths Intact
    terminal: true
  - id: BYPASS-OR-PATCH-BLOCKED
    title: Blocked by [CODING-RULES-BYPASS] or [ANTI-PATCH-BYPASS]
    terminal: true
transitions:
  - id: TR-075-TRAVERSE-SAFE
    title: Traverse Workspace Skipping Symlinks and Excluded Directories
    from:
      - WORKSPACE-TRAVERSING
    to: ANTIBYPASS-EVALUATING
    trigger: walkFiles skips symbolic links and POLYGLOT_EXCLUDED_DIR_SET
  - id: TR-075-PASS-ANTIBYPASS
    title: Pass Verification with Zero Bypass or Protected Path Violations
    from:
      - ANTIBYPASS-EVALUATING
    to: ANTIBYPASS-COMPLIANT
    trigger: All active stack configs preserve strictness and patch touches no protected path
  - id: TR-075-BLOCK-BYPASS
    title: Block Weakened Coding Rules or Protected Path Patch
    from:
      - ANTIBYPASS-EVALUATING
    to: BYPASS-OR-PATCH-BLOCKED
    trigger: Weakened config, symlinked rule file, or patch on protected path is detected
---

## Purpose

Defines the deterministic lifecycle for polyglot anti-bypass detection and protected-path enforcement (`UC-075-POLYGLOT-CODING-RULES-ANTIBYPASS`).

## Invariants

`walkFiles` never follows symbolic links, `POLYGLOT_EXCLUDED_DIR_SET` is shared, and `PROTECTED_BYPASS_PATTERNS` stays aligned with `guard-branch.cjs` and `STARTER_GUARD_BRANCH_CJS`.

## State Semantics

- `WORKSPACE-TRAVERSING`: initial state scanning workspace files while skipping symlinks and `POLYGLOT_EXCLUDED_DIR_SET`.
- `ANTIBYPASS-EVALUATING`: intermediate state evaluating `[CODING-RULES-BYPASS]` and `[ANTI-PATCH-BYPASS]`.
- [ANTIBYPASS-COMPLIANT -> NOMINAL]
- [BYPASS-OR-PATCH-BLOCKED -> FAIL]

## Transition Semantics

- `TR-075-TRAVERSE-SAFE`: `WORKSPACE-TRAVERSING -> ANTIBYPASS-EVALUATING` safely skipping symlinks and excluded directories.
- `TR-075-PASS-ANTIBYPASS`: `ANTIBYPASS-EVALUATING -> ANTIBYPASS-COMPLIANT` with zero violations.
- `TR-075-BLOCK-BYPASS`: `ANTIBYPASS-EVALUATING -> BYPASS-OR-PATCH-BLOCKED` emitting `[CODING-RULES-BYPASS]` or `[ANTI-PATCH-BYPASS]`.

## Boundaries

Applies to `coding-rules-bypass.ts`, `progressive-friction.ts`, `guard-branch.cjs`, and `coding-rules-templates.ts`.
