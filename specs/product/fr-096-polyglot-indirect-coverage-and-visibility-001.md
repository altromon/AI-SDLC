---
id: FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
type: functional-requirement
title: Polyglot Indirect Line Coverage Normalization, Multi-Project Merging, Exact Function Line Ranges, and Visibility-Aware Gate 1 Enforcement
status: draft
derived-from:
  - UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE
  - scenario-ref: SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE
uses-terms:
  - TERM-096-POLYGLOT-INDIRECT-COVERAGE
---


## Requirement

1. **Polyglot Line-Level Coverage Parity (`readCoveredLinesByFile`)**:
   - `readCoveredLinesByFile` (`packages/core/src/verifiers/coverage-normalizer.ts`) MUST parse line-level covered line numbers from:
     - **JaCoCo XML** (`jacoco.xml`, `target/site/jacoco/jacoco.xml`, `build/reports/jacoco/test/jacocoTestReport.xml`, and standard JaCoCo output paths) by combining `<package name="...">` and `<sourcefile name="...">` with `<line nr="..." ci="..."/>` entries where `ci > 0`.
     - **Go coverprofile** (`coverage.out`, `coverage/coverage.out`, `reports/coverage.out`) by parsing `<file>:<startLine>.<col>,<endLine>.<col> <stmts> <count>` and expanding all integer lines in `[startLine..endLine]` where `count > 0`.
   - **Multi-Project .NET Cobertura XML Discovery & Merging**: `readCoveredLinesByFile` MUST recursively discover all `**/TestResults/**/coverage.cobertura.xml` files (respecting excluded directories) and MUST merge covered-line maps across all discovered coverage files (across formats and projects) rather than returning on the first matched file.

2. **Exact Function Line Range Matching (`isFunctionCoveredByLines`)**:
   - `isFunctionCoveredByLines` (`packages/core/src/verifiers/quality-gate.ts`) MUST check covered lines strictly within each analyzed function's exact `[startLine, endLine]` boundaries (inclusive).
   - The legacy `+ 4` line overflow MUST be eliminated so covered lines belonging to an adjacent function never trigger false-positive indirect coverage for an uncovered function.

3. **Cross-Language Function Visibility Extraction (`public` vs `non-public`)**:
   - Both TypeScript AST and polyglot scanners MUST extract and propagate normalized function/method visibility (`public` vs `non-public`) into `FunctionMetrics` and `AnalysisResult`.
   - `non-public` MUST cover `private`, `protected`, `internal`, package-private, non-exported TypeScript/JavaScript helpers, Python `_`-prefixed helpers, Go unexported lowercase functions, and Rust non-`pub` functions; exported/`public` symbols MUST be classified as `public`.

4. **Visibility-Aware Gate 1 Policy (`thresholds.test_enforcement.indirect_coverage_scope`)**:
   - `quality-policy.yaml` and `QualityPolicy` (`applyTestEnforcement`) MUST support `thresholds.test_enforcement.indirect_coverage_scope` with enum values:
     - `non-public` (**default** when omitted): Indirect line coverage satisfies Gate 1 for `non-public` functions/methods only; `public`/exported functions/methods still require direct unit-test references.
     - `all`: Indirect line coverage satisfies Gate 1 for all functions/methods (backward-compatible).
     - `none`: Indirect line coverage is disabled; all functions/methods require direct unit-test references.

## Rationale

Extending line-level coverage parsing to JaCoCo XML, Go coverprofile, and merged multi-project .NET Cobertura XML achieves polyglot parity for Gate 1 indirect coverage. Enforcing exact `[startLine, endLine]` ranges eliminates adjacent-function false positives, and defaulting `indirect_coverage_scope` to `non-public` ensures internal helpers exercised through public API tests pass cleanly while public contracts retain explicit unit-test coverage.
