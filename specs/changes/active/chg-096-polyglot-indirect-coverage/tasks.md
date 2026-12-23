---
id: TSK-PLAN-CHG-096-POLYGLOT-INDIRECT-COVERAGE
type: task-plan
change-id: CHG-096-POLYGLOT-INDIRECT-COVERAGE
title: 'Verifiable Tasks Breakdown: Polyglot Indirect Line Coverage and Visibility-Aware Gate 1'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 5
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-096-01
    title: Add FunctionVisibility, IndirectCoverageScope, FunctionMetrics.endLine/visibility, and Fail-Closed indirect_coverage_scope Policy Parsing
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    implements-components:
      - CMP-096-POLYGLOT-INDIRECT-COVERAGE
    satisfies-requirements:
      - FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    implements-contracts:
      - VisibilityAwareQualityGate.applyIndirectCoverageScope
      - VisibilityAwareQualityGate.applyTestEnforcement
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm run typecheck && pnpm test -- packages/core/tests/ast-quality-gate.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-096-02
    title: Implement JaCoCo XML, Go Coverprofile, Recursive .NET TestResults Cobertura Discovery, and Multi-Report Merging in coverage-normalizer.ts
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-096-01
    implements-components:
      - CMP-096-POLYGLOT-INDIRECT-COVERAGE
    satisfies-requirements:
      - FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    implements-contracts:
      - PolyglotCoveredLinesNormalizer.mergeCoveredLines
      - PolyglotCoveredLinesNormalizer.scanXmlBlocks
      - PolyglotCoveredLinesNormalizer.parseJacocoCoveredLines
      - PolyglotCoveredLinesNormalizer.parseGoCoverLineRange
      - PolyglotCoveredLinesNormalizer.parseGoCoverProfileLines
      - PolyglotCoveredLinesNormalizer.findDotNetTestResultsCobertura
      - PolyglotCoveredLinesNormalizer.readCoveredLinesByFile
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/coverage-normalizer.spec.ts packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-096-03
    title: Extract Exact endLine and Normalized public/non-public Visibility Across TypeScript AST, Python AST, and Polyglot Scanners
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-096-01
    implements-components:
      - CMP-096-POLYGLOT-INDIRECT-COVERAGE
    satisfies-requirements:
      - FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    implements-contracts:
      - PolyglotFunctionVisibilityExtractor.resolveTsFunctionVisibility
      - PolyglotFunctionVisibilityExtractor.extractModifierPrefix
      - PolyglotFunctionVisibilityExtractor.classifyPolyglotVisibility
      - PolyglotFunctionVisibilityExtractor.extractFunctionsTypeScriptAst
      - PolyglotFunctionVisibilityExtractor.extractFunctionsPythonAst
      - PolyglotFunctionVisibilityExtractor.extractFunctionsPolyglot
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/ast-quality-gate.spec.ts packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-096-04
    title: Enforce Exact [startLine, endLine] Coverage Boundaries and Visibility-Aware indirect_coverage_scope in quality-gate.ts
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-096-02
      - TSK-096-03
    implements-components:
      - CMP-096-POLYGLOT-INDIRECT-COVERAGE
    satisfies-requirements:
      - FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
    implements-contracts:
      - VisibilityAwareQualityGate.isIndirectCoverageAllowed
      - VisibilityAwareQualityGate.isFunctionCoveredByLines
      - VisibilityAwareQualityGate.isFunctionSatisfiedByTests
      - VisibilityAwareQualityGate.auditUnitTestsPerFunction
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/ast-quality-gate.spec.ts packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts && pnpm run verify:quality
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-096-05
    title: Implement Executable BDD Steps (sb-096-*), Verify Typecheck, Unit Suite, and Full 12 Quality Gates
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-096-04
    implements-components:
      - CMP-096-POLYGLOT-INDIRECT-COVERAGE
    satisfies-requirements:
      - FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001
      - UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE
    implements-contracts:
      - PolyglotCoveredLinesNormalizer.readCoveredLinesByFile
      - PolyglotFunctionVisibilityExtractor.classifyPolyglotVisibility
      - VisibilityAwareQualityGate.auditUnitTestsPerFunction
    verification:
      method: quality-gate
      command-or-criteria: pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all
    assigned-to: agent-developer
    status: COMPLETED
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-096-POLYGLOT-INDIRECT-COVERAGE

All tasks trace to `UC-096-POLYGLOT-INDIRECT-COVERAGE-GATE`, `FR-096-POLYGLOT-INDIRECT-COVERAGE-AND-VISIBILITY-001`, `SB-096-NOMINAL-POLYGLOT-INDIRECT-COVERAGE`, `SB-096-FAIL-1-PUBLIC-METHOD-OR-MISSING-COVERAGE`, and `CMP-096-POLYGLOT-INDIRECT-COVERAGE`.

| Task ID | Scope | Autonomy | Verification |
| :--- | :--- | :---: | :--- |
| `TSK-096-01` | Core types (`FunctionVisibility`, `IndirectCoverageScope`, `endLine`, `visibility`, `indirect_coverage_scope`) + fail-closed `applyTestEnforcement` validation | `AUTONOMOUS` | `pnpm run typecheck && pnpm test -- packages/core/tests/ast-quality-gate.spec.ts` |
| `TSK-096-02` | `parseJacocoCoveredLines`, `parseGoCoverProfileLines`, recursive `findDotNetTestResultsCobertura`, `mergeCoveredLines`, unified `readCoveredLinesByFile` | `AUTONOMOUS` | `pnpm test -- packages/core/tests/coverage-normalizer.spec.ts packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts` |
| `TSK-096-03` | Exact `endLine` and normalized `visibility` in `typescript-ast.ts`, `python-ast.ts`, and `polyglot-scanner.ts` (C#, Java, Kotlin, Go, Rust, Python, C/C++) | `AUTONOMOUS` | `pnpm test -- packages/core/tests/ast-quality-gate.spec.ts packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts` |
| `TSK-096-04` | Exact `[startLine, endLine]` `isFunctionCoveredByLines` (removing `+ 4` overflow) + visibility-aware `isIndirectCoverageAllowed` / `isFunctionSatisfiedByTests` / `auditUnitTestsPerFunction` + self-check `pnpm run verify:quality` under default `non-public` scope | `AUTONOMOUS` | `pnpm test -- packages/core/tests/ast-quality-gate.spec.ts packages/core/tests/chg-096-polyglot-indirect-coverage.spec.ts && pnpm run verify:quality` |
| `TSK-096-05` | Executable BDD steps (`sb-096-*`), `check:fix`, `typecheck`, full `pnpm test`, repo self-check `pnpm run verify:quality`, and `pnpm run verify:all` | `AUTONOMOUS` | `pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all` |
