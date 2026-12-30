# language: en
# Source: specs/product/sb-098-fail-architecture-verification-gaps.md
@SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS @automated @regression @UC-098-ARCHITECTURE-VERIFICATION-COVERAGE @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Fail Closed on Unlinked Executable Verification Entries, Missing Non-Executable Rationale, Forbidden Boundary Imports, or Empty Source-Paths Glob
  Scenario: Fail Closed on Unlinked Executable Verification Entries, Missing Non-Executable Rationale, Forbidden Boundary Imports, or Empty Source-Paths Glob
    Given a repository with instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ exhibiting one or more verification gaps such as an executable verification[] entry with no matching automated test tag or test reference (or missing/failing active evidence), a kind non-executable verification[] entry with missing or blank rationale, a CMP architecture-boundaries rule whose code-graph imports violate forbidden-dependencies or escape allowed-dependencies, or a CMP architecture-boundaries.source-paths glob matching zero source files
    When aisdlc verify schemas, verify testing, or verify traceability is executed against the repository
    Then the verification gate fails closed with deterministic actionable diagnostics identifying the offending architecture artifact ID, verification entry ID or boundary rule, and specific violation kind (schema error, missing test linkage or evidence, missing non-executable rationale, zero-matched source-paths glob, or forbidden/disallowed import edge)
    And LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE transitions to AVC-FAILED so silent false-green architecture checks are blocked
