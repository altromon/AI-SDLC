---
id: CMP-096-POLYGLOT-INDIRECT-COVERAGE
type: component
title: Polyglot Indirect Line Coverage Normalizer and Visibility-Aware Gate 1 Engine
status: proposed
version: 1.0.0
schema-version: '1.0'
level: 2
bounded-context: BC-AI-SDLC-GOVERNANCE
parent-component: CMP-CORE
implementation-type: dll
implements-use-cases:
  - UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
satisfies-requirements:
  - FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
hosted-in-enclave: SEC-ENC-DMZ
interfaces:
  - name: PolyglotCoveredLinesNormalizer
    protocol: In-Process API
  - name: PolyglotFunctionVisibilityExtractor
    protocol: In-Process API
  - name: VisibilityAwareQualityGate
    protocol: In-Process API
supersedes: null
superseded-by: null
citations:
  - id: UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
    digest: sha256:458317eb16840d3ab5efe39bce7e6af15800988068a4b1033a75eeced13c1a7d
    comment: Primary use case driving polyglot indirect line coverage and visibility-aware Gate 1.
  - id: FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    digest: sha256:d3df8346a2e4cb1d440b52e73c1cf858b074c97c71d8766bbf0c02c02530beb1
    comment: Functional requirements for polyglot coverage parsing, exact line ranges, visibility extraction, and policy scope.
verification:
  - id: ARCH-VER-CMP-096-01
    kind: contract-test
    rule: "Polyglot coverage normalizer evaluates exact line ranges and visibility-aware indirect coverage."
    verified-by-tests:
      - packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts
architecture-boundaries:
  source-paths:
    - packages/core/src/verifiers/coverage-normalizer.ts
  forbidden-dependencies:
    - packages/cli/src/**
    - packages/mcp/src/**
---

# CMP-096-POLYGLOT-INDIRECT-COVERAGE: Polyglot Indirect Line Coverage Normalizer and Visibility-Aware Gate 1 Engine

## 1. Responsibility & Hexagonal Boundaries
Subcomponent of `CMP-CORE` (`@aisdlc/core`) within `BC-AI-SDLC-GOVERNANCE` fulfilling `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001` (`SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE`, `SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE`):

- **Driving Adapters (`@aisdlc/cli`)**:
  - `aisdlc verify quality` invokes `verifyQualityGate` (`packages/core/src/verifiers/quality-gate.ts`), passing `quality-policy.yaml` thresholds including `thresholds.test_enforcement.indirect_coverage_scope`.
- **Application Core (`@aisdlc/core`)**:
  - **Polyglot Line-Level Coverage Normalizer (`packages/core/src/verifiers/coverage-normalizer.ts`)**: Parses covered line numbers from LCOV, Cobertura XML, JaCoCo XML (`<package>` + `<sourcefile>` + `<line nr ci>` where `ci > 0`), and Go coverprofile (`<file>:<start>.<col>,<end>.<col> <stmts> <count>` expanding `[start..end]` where `count > 0`); recursively discovers `**/TestResults/**/coverage.cobertura.xml` while honoring excluded directories; merges covered-line sets deterministically across all discovered reports.
  - **AST & Polyglot Visibility + Exact Range Extractors (`packages/core/src/verifiers/ast/typescript-ast.ts`, `python-ast.ts`, `polyglot-scanner.ts`)**: Extracts exact 1-based `[line, endLine]` inclusive function boundaries and normalized `visibility: 'public' | 'non-public'` into `FunctionMetrics` / `AnalysisResult`.
  - **Visibility-Aware Gate 1 Engine (`packages/core/src/verifiers/quality-gate.ts`)**: Validates `thresholds.test_enforcement.indirect_coverage_scope` (`non-public` default, `all`, `none`), evaluates exact `[startLine, endLine]` coverage in `isFunctionCoveredByLines` (zero `+ 4` overflow), and enforces visibility-scoped indirect coverage in `auditUnitTestsPerFunction`.
- **Driven Adapters**: Local repository filesystem (source files, test files, `quality-policy.yaml`, and coverage artifacts confined within workspace root via `isSafeWithinRoot` / `safeRealpath`).

## 2. Component Interaction Diagram

```mermaid
flowchart LR
    CLI["aisdlc verify quality"] --> QG["quality-gate.ts\n(verifyQualityGate\n+ auditUnitTestsPerFunction)"]
    QG --> AST["native-ast-orchestrator.ts\n(typescript-ast / python-ast\n/ polyglot-scanner)"]
    QG --> COV["coverage-normalizer.ts\n(readCoveredLinesByFile\n+ mergeCoveredLines)"]
    AST -->|"FunctionMetrics\n(line, endLine, visibility)"| QG
    COV -->|"Map<file, Set<lineNo>>\n(LCOV + Cobertura + JaCoCo + Go)"| QG
    QG -->|"isIndirectCoverageAllowed\n+ isFunctionCoveredByLines"| RES["QualityGateResult\n(PASS / FAIL)"]
```

## 3. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-23 | agent-system-architect | Initial component specification for polyglot indirect coverage and visibility-aware Gate 1 | CHG-096-POLYGLOT-INDIRECT-COVERAGE |
