---
id: TERM-096-POLYGLOT-INDIRECT-COVERAGE
type: domain-term
title: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1 Enforcement
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---


## Definition

A deterministic Gate 1 (`aisdlc verify quality`) test-enforcement mechanism in `BC-AI-SDLC-GOVERNANCE` that combines two capabilities: (1) polyglot line-level coverage normalization and multi-report merging (`readCoveredLinesByFile`) across Istanbul JSON, LCOV, Cobertura XML (including recursive multi-project `.NET` `**/TestResults/**/coverage.cobertura.xml`), JaCoCo XML (Java/Kotlin), Go coverprofile (`coverage.out`), and LLVM-cov JSON, evaluated strictly against each function's exact `[startLine, endLine]` boundaries without adjacent-function overflow; and (2) visibility-aware enforcement (`thresholds.test_enforcement.indirect_coverage_scope`: `non-public` default, `all`, or `none`) driven by normalized `public` vs `non-public` visibility extracted by TypeScript AST and polyglot scanners into `FunctionMetrics` / `AnalysisResult`.

## Distinguish From

Differs from aggregate repository coverage percentages (`CodeCoverageSummary` lines/branches/functions %), which check global thresholds rather than per-function Gate 1 unit-test enforcement. Also differs from direct unit-test symbol matching, which checks whether a function name is explicitly referenced in test files regardless of runtime line execution.

## Usage

Enforced by `packages/core/src/verifiers/coverage-normalizer.ts` (`readCoveredLinesByFile`), `packages/core/src/verifiers/quality-gate.ts` (`isFunctionCoveredByLines`, `applyTestEnforcement`, `QualityPolicy`), TypeScript AST and polyglot function scanners (`FunctionMetrics` / `AnalysisResult`), and `quality-policy.yaml` (`thresholds.test_enforcement.indirect_coverage_scope`).
