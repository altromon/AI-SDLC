---
id: UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
type: use-case
title: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1 Verification
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-096-POLYGLOT-INDIRECT-COVERAGE
---


# UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1 Verification

## Summary
As an ACT-HUMAN-ENGINEER
I want Gate 1 (`aisdlc verify quality`) to parse and merge line-level coverage across JaCoCo XML, Go coverprofile, and multi-project .NET Cobertura XML reports using exact function `[startLine, endLine]` boundaries and visibility-aware `indirect_coverage_scope` enforcement (`non-public` default, `all`, `none`)
To prevent false-positive missing-test failures on well-tested non-public helpers across polyglot repositories while still requiring direct unit-test references for public/exported APIs.

## Preconditions
- `[PRE-1]` The workspace contains analyzable source files (TypeScript/JavaScript, Python, Java/Kotlin, Go, C#/.NET, Rust, or C/C++), a `quality-policy.yaml` with `thresholds.test_enforcement.require_function_unit_tests: true` and a valid `indirect_coverage_scope` (`non-public`, `all`, or `none`), and zero or more supported line-level coverage reports (Istanbul JSON, LCOV, Cobertura XML, JaCoCo XML, Go coverprofile, or LLVM-cov JSON).
- `[PRE-2]` Both TypeScript AST and polyglot function scanners extract exact `[startLine, endLine]` line ranges and normalized function visibility (`public` vs `non-public`) into `FunctionMetrics` / `AnalysisResult`.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs Gate 1 (`aisdlc verify quality`), transitioning `LC-096-INDIRECT-COVERAGE-EVALUATION-LIFECYCLE` from `COVERAGE-EVAL-PENDING` to `COVERAGE-EVAL-ANALYZING`.
2. `readCoveredLinesByFile` (`packages/core/src/verifiers/coverage-normalizer.ts`) discovers and merges all supported coverage artifacts in the workspace — including JaCoCo XML (`<package name>` + `<sourcefile name>` + `<line nr ci>` where `ci > 0`), Go coverprofile (`<file>:<startLine>.<col>,<endLine>.<col> <stmts> <count>` expanding `[startLine..endLine]` where `count > 0`), and all recursive `**/TestResults/**/coverage.cobertura.xml` reports across multi-project .NET solutions while respecting excluded directories.
3. For each analyzed function lacking a direct name reference in unit tests, `isFunctionCoveredByLines` (`packages/core/src/verifiers/quality-gate.ts`) evaluates line-level coverage strictly within the function's exact `[startLine, endLine]` boundaries (eliminating the `+ 4` adjacent-function line overflow).
4. Gate 1 evaluates `thresholds.test_enforcement.indirect_coverage_scope` from `quality-policy.yaml`:
   - `non-public` (default): indirect line coverage satisfies Gate 1 only for `non-public` functions/methods (`private`, `protected`, `internal`, package-private, non-exported TS/JS helpers, Python `_`-prefixed helpers, Go unexported lowercase functions, Rust non-`pub` functions), while `public`/exported functions/methods still require direct unit-test references.
   - `all`: indirect line coverage satisfies Gate 1 for both `public` and `non-public` functions/methods (backward-compatible).
   - `none`: indirect line coverage is disabled and every function/method requires a direct unit-test reference.
5. When every analyzed function satisfies either direct unit-test reference or permitted visibility-aware indirect line coverage within its exact `[startLine, endLine]` range, Gate 1 transitions to `COVERAGE-EVAL-PASSED` and exits cleanly.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` A `public`/exported function lacks a direct unit-test reference under `indirect_coverage_scope: non-public` (even when covered by line coverage), any function lacks a direct reference under `indirect_coverage_scope: none`, or a `non-public` function has zero covered lines inside its exact `[startLine, endLine]` boundaries (including when only an adjacent function's lines are covered), transitioning to `COVERAGE-EVAL-FAILED` with deterministic Gate 1 diagnostics.

## Non-Functional Constraints
- **Zero Adjacent-Function False Positives**: `isFunctionCoveredByLines` MUST NOT probe beyond a function's exact `endLine`; lines belonging to neighboring functions MUST NEVER satisfy coverage for an uncovered function.
- **Deterministic Multi-Report Merging**: Coverage discovery MUST respect excluded directories (`node_modules`, `.git`, `bin`, `obj`, etc.) and produce identical merged covered-line sets regardless of filesystem traversal order.
- **Backward-Compatible Configuration**: Existing `quality-policy.yaml` files omitting `indirect_coverage_scope` MUST default cleanly to `non-public` without schema errors.
