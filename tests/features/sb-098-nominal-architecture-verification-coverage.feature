# language: en
# Source: specs/product/sb-098-nominal-architecture-verification-coverage.md
@SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE @automated @regression @UC-098-ARCHITECTURE-VERIFICATION-COVERAGE @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Verify Minimal and Full arc42 Schemas, Executable Test Linkage, Non-Executable Rationale, and Code-Graph Component Boundaries
  Scenario: Verify Minimal and Full arc42 Schemas, Executable Test Linkage, Non-Executable Rationale, and Code-Graph Component Boundaries
    Given a repository containing instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ across minimal (ARCH-INTRO, CMP, ADR) and/or full arc42 sections registered in TYPE_TO_SCHEMA_MAP
    And executable verification[] entries (kind in fitness-function, contract-test, e2e, bdd, infra-test, performance) deterministically linked to automated .feature tags or test files (with passing verification evidence when evidence checking is active), plus optional kind non-executable entries with a non-empty rationale
    And optional CMP architecture-boundaries declarations whose source-paths match at least one source file in code-graph and whose resolved imports satisfy allowed-dependencies with zero forbidden-dependencies violations
    When aisdlc verify schemas, verify testing, and verify traceability are executed against the repository
    Then every instantiated minimal and full arc42 document validates cleanly against its closed JSON Schema in schemas/architecture/ while legacy architecture files without optional verification[] or architecture-boundaries remain backward-compatible
    And the dynamic architecture coverage gate audits only instantiated architecture documents, confirms deterministic test linkage (and active passing evidence) for all executable verification[] entries, and accepts non-executable entries carrying a non-empty rationale
    And the code-graph component boundary fitness check confirms non-empty source-paths resolution and zero dependency boundary violations, transitioning LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE to AVC-VERIFIED
