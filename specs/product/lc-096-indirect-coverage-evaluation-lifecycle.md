---
id: LC-096-INDIRECT-COVERAGE-EVALUATION-LIFECYCLE
type: domain-lifecycle
title: Polyglot Indirect Coverage and Visibility-Aware Gate 1 Evaluation State Machine
status: draft
subject: TERM-096-POLYGLOT-INDIRECT-COVERAGE
states:
  - id: COVERAGE-EVAL-PENDING
    title: Gate 1 Coverage Evaluation Requested
    initial: true
  - id: COVERAGE-EVAL-ANALYZING
    title: Merging Polyglot Coverage Reports and Evaluating Function Visibility Scope
  - id: COVERAGE-EVAL-PASSED
    title: All Functions Satisfied Direct Reference or Permitted Indirect Coverage
    terminal: true
  - id: COVERAGE-EVAL-FAILED
    title: Missing Direct Reference or Uncovered Exact Function Line Range Detected
    terminal: true
transitions:
  - id: TR-096-START
    title: Begin Polyglot Indirect Coverage and Visibility Evaluation
    from:
      - COVERAGE-EVAL-PENDING
    to: COVERAGE-EVAL-ANALYZING
    trigger: Gate 1 (aisdlc verify quality) runs with require_function_unit_tests enabled
  - id: TR-096-PASS
    title: Confirm Direct Reference or Permitted Visibility-Aware Indirect Coverage
    from:
      - COVERAGE-EVAL-ANALYZING
    to: COVERAGE-EVAL-PASSED
    trigger: Every analyzed function either has a direct unit-test reference or is permitted by indirect_coverage_scope and has at least one covered line within its exact [startLine, endLine] range
  - id: TR-096-BLOCK
    title: Reject Missing Direct Reference or Uncovered Exact Function Range
    from:
      - COVERAGE-EVAL-ANALYZING
    to: COVERAGE-EVAL-FAILED
    trigger: A public function lacks a direct test reference under non-public scope, any function lacks a direct reference under none scope, or an eligible function has no covered lines inside its exact [startLine, endLine] boundaries
---

## Purpose

Defines the deterministic state machine governing `TERM-096-POLYGLOT-INDIRECT-COVERAGE` when Gate 1 (`aisdlc verify quality`) merges polyglot line-level coverage reports and enforces `thresholds.test_enforcement.indirect_coverage_scope` against exact `[startLine, endLine]` function boundaries.

## Invariants

Every non-terminal state (`COVERAGE-EVAL-PENDING`, `COVERAGE-EVAL-ANALYZING`) has a directed path to a terminal state. Line-level coverage evaluation MUST inspect only `[startLine, endLine]` inclusive (never `endLine + 4`), MUST merge all discovered coverage artifacts deterministically across projects while honoring exclude patterns, and MUST fail closed (`COVERAGE-EVAL-FAILED`) whenever a function violates the configured `indirect_coverage_scope`.

## State Semantics

- `COVERAGE-EVAL-PENDING`: initial state before Gate 1 invokes `readCoveredLinesByFile` and function visibility analysis.
- `COVERAGE-EVAL-ANALYZING`: active state where polyglot coverage reports (JaCoCo XML, Go coverprofile, recursive multi-project Cobertura XML, Istanbul JSON, LCOV, LLVM-cov JSON) are parsed and merged, and each function's visibility (`public` vs `non-public`) and exact `[startLine, endLine]` range are checked against `indirect_coverage_scope`.
- [COVERAGE-EVAL-PASSED -> NOMINAL]
- [COVERAGE-EVAL-FAILED -> FAIL]

## Transition Semantics

- `TR-096-START`: `COVERAGE-EVAL-PENDING -> COVERAGE-EVAL-ANALYZING` when Gate 1 begins function test-enforcement verification.
- `TR-096-PASS`: `COVERAGE-EVAL-ANALYZING -> COVERAGE-EVAL-PASSED` when all functions satisfy direct test reference or eligible indirect line coverage within exact `[startLine, endLine]` boundaries.
- `TR-096-BLOCK`: `COVERAGE-EVAL-ANALYZING -> COVERAGE-EVAL-FAILED` when a public function lacks a direct test reference under `non-public` scope, any function lacks a direct reference under `none` scope, or an eligible function has zero covered lines within its exact `[startLine, endLine]` range.

## Boundaries

Applies to `packages/core/src/verifiers/coverage-normalizer.ts`, `packages/core/src/verifiers/quality-gate.ts`, TypeScript AST and polyglot function scanners, and `quality-policy.yaml` within `BC-AI-SDLC-GOVERNANCE`.
