---
id: LC-095-OUTPUT-TOKEN-OPTIMIZATION-LIFECYCLE
type: domain-lifecycle
title: Output Token Optimization Enforcement and Targeted Quality Verification State Machine
status: draft
subject: TERM-095-OUTPUT-TOKEN-OPTIMIZATION
states:
  - id: OPTIMIZATION-PENDING
    title: Authoring or Verification Requested
    initial: true
  - id: OPTIMIZATION-VALIDATING
    title: Validating Lean SDD Artifacts, QA/Dev Boundaries, and Targeted Quality Scope
  - id: OPTIMIZATION-COMPLIANT
    title: Output-Token-Optimized Workflow and Targeted Verification Passed
    terminal: true
  - id: OPTIMIZATION-VIOLATED
    title: Unscoped Target, Bloated Artifact, or Boundary Violation Detected
    terminal: true
transitions:
  - id: TR-095-START
    title: Begin Output Token Optimization Validation
    from:
      - OPTIMIZATION-PENDING
    to: OPTIMIZATION-VALIDATING
    trigger: An agent or engineer invokes aisdlc change new, aisdlc verify quality --files, or audits rules and SDD artifacts
  - id: TR-095-VERIFY-PASS
    title: Confirm Lean Authoring, Boundary Compliance, and Targeted Quality Pass
    from:
      - OPTIMIZATION-VALIDATING
    to: OPTIMIZATION-COMPLIANT
    trigger: Targeted files are confined within workspace and pass quality thresholds, SDD skeletons are compact with ID citations, and cross-IDE rules enforce QA/Dev boundaries and surgical edits
  - id: TR-095-VERIFY-BLOCK
    title: Reject Unscoped Targets, Bloated Artifacts, or Rule Drift
    from:
      - OPTIMIZATION-VALIDATING
    to: OPTIMIZATION-VIOLATED
    trigger: Targeted quality paths escape workspace or do not exist, quality thresholds fail, or SDD/agent artifacts contain duplicate directives or unscoped bloat
---

## Purpose

Defines the deterministic state machine governing `TERM-095-OUTPUT-TOKEN-OPTIMIZATION` across compact SDD scaffolding (`aisdlc change new`), targeted per-file quality verification (`aisdlc verify quality --files <paths...>`), and cross-IDE rule/template compliance.

## Invariants

Every non-terminal state (`OPTIMIZATION-PENDING`, `OPTIMIZATION-VALIDATING`) has a directed path to a terminal state. Targeted per-file verification evaluates only workspace-confined, existing file paths and fails closed (`OPTIMIZATION-VIOLATED`) on path traversal, missing files, or threshold breaches without mutating workspace files.

## State Semantics

- `OPTIMIZATION-PENDING`: initial state when scaffolding a change, running targeted per-file quality verification, or checking cross-IDE optimization rules.
- `OPTIMIZATION-VALIDATING`: intermediate state where `@aisdlc/core` and `@aisdlc/cli` validate workspace confinement for `--files`, evaluate AST complexity/maintainability metrics on targeted files, emit compact SDD skeletons with upstream ID citations, and check synchronized rules.
- [OPTIMIZATION-COMPLIANT -> NOMINAL]
- [OPTIMIZATION-VIOLATED -> FAIL]

## Transition Semantics

- `TR-095-START`: `OPTIMIZATION-PENDING -> OPTIMIZATION-VALIDATING` when `aisdlc change new`, `aisdlc verify quality --files`, or optimization rule verification begins.
- `TR-095-VERIFY-PASS`: `OPTIMIZATION-VALIDATING -> OPTIMIZATION-COMPLIANT` when targeted files pass quality checks within workspace bounds and lean SDD/rule contracts hold.
- `TR-095-VERIFY-BLOCK`: `OPTIMIZATION-VALIDATING -> OPTIMIZATION-VIOLATED` when `--files` contains out-of-workspace/missing paths, targeted quality metrics fail, or rule/template consistency fails.

## Boundaries

Applies to `aisdlc verify quality --files <paths...>`, `aisdlc change new` (`sdd_change_new`), `templates/sdd/*.template.md`, `.agent/rules/`, `.agent/agents/`, `.agent/skills/`, and `packages/core/src/init/agent-templates.ts` in `BC-AGENT-INTERFACE`.
