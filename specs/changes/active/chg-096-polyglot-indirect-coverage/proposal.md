---
id: CHG-096-POLYGLOT-INDIRECT-COVERAGE
type: spec-change-proposal
title: "Polyglot Indirect Line Coverage and Visibility-Aware Gate 1"
status: draft
author: "agent-system-architect"
pdac-scope: cited
citations:
  - id: UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
    digest: sha256:458317eb16840d3ab5efe39bce7e6af15800988068a4b1033a75eeced13c1a7d
    comment: Primary use case driving this increment.
  - id: FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    digest: sha256:d3df8346a2e4cb1d440b52e73c1cf858b074c97c71d8766bbf0c02c02530beb1
    comment: Normative requirements for polyglot line coverage, exact ranges, visibility extraction, and policy scope.
  - id: SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE
    digest: sha256:b15d4a39fab93f4178437f6fb61ea6285cc7b6f1ece6ccc180e608a6e3aab893
    comment: Nominal polyglot indirect coverage and visibility scope scenario.
  - id: SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE
    digest: sha256:292bfc270f623ce4be4f9a04b330d47a1d926c8308d8b343d5ccf8e2bda95045
    comment: Fail-closed public-method, none-scope, and adjacent-line overflow rejection scenario.
  - id: CMP-096-POLYGLOT-INDIRECT-COVERAGE
    digest: sha256:1ff32fde687fb6556eb54a581a62249c54f980337b139cf0e5e0e7aed3524e6f
    comment: Target architecture component.
---

# Change Proposal: CHG-096-POLYGLOT-INDIRECT-COVERAGE

## 1. Motivation and Scope
Implements `UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE` and `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001` within `CMP-096-POLYGLOT-INDIRECT-COVERAGE` to deliver polyglot parity and eliminate false positives in Gate 1 (`aisdlc verify quality`) indirect unit-test coverage:
1. **Polyglot Line-Level Coverage Parity & Merging (`packages/core/src/verifiers/coverage-normalizer.ts`)**: Parse covered lines from JaCoCo XML (`ci > 0`) and Go coverprofile (`count > 0`, expanding `[startLine..endLine]`), recursively discover `**/TestResults/**/coverage.cobertura.xml` across multi-project `.NET` solutions while respecting excluded directories, and merge all discovered coverage reports into a unified per-file map.
2. **Exact Function Line Ranges & Visibility Extraction (`packages/core/src/verifiers/ast/{typescript-ast,python-ast,polyglot-scanner}.ts`, `packages/core/src/types/index.ts`)**: Emit exact 1-based `endLine` and normalized `visibility: 'public' | 'non-public'` on `FunctionMetrics` and `AnalysisResult`, eliminating the `+ 4` adjacent-function line overflow in `isFunctionCoveredByLines`.
3. **Visibility-Aware Gate 1 Enforcement (`packages/core/src/verifiers/quality-gate.ts`)**: Support `thresholds.test_enforcement.indirect_coverage_scope` (`non-public` default, `all`, `none`) in `QualityPolicy` and `auditUnitTestsPerFunction`, with backward-compatible defaulting when omitted from `quality-policy.yaml`.

## 2. Evaluated External Dependencies
- None. Uses existing Node.js built-ins and `ts-morph` (MIT) already approved under `license-policy.yaml`.
