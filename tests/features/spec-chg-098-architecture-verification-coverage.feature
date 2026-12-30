# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-098-architecture-verification-coverage/spec.md
# ID Requerimiento: SPEC-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001 @UC-098-ARCHITECTURE-VERIFICATION-COVERAGE @functional @automated
Feature: Deterministic Architecture Verification Coverage for Minimal and Full arc42
  As an ACT-HUMAN-ENGINEER
  I want minimal and full arc42 artifacts to validate against closed JSON Schemas and have executable verification[] entries and CMP-* code-graph boundaries enforced dynamically
  So that architectural drift and coupling violations are caught deterministically without breaking legacy repositories

  @nominal
  Scenario: Minimal and full arc42 artifacts with linked executable verification, non-executable rationale, and compliant CMP boundaries pass all gates
    Given a repository with instantiated minimal and full arc42 documents under architecture/, docs/architecture/, or specs/architecture/
    And executable verification[] entries linked to automated tests or .feature tags plus a non-executable entry with a non-empty rationale
    And a CMP-* component declaring architecture-boundaries whose source-paths match source files in code-graph with zero forbidden or out-of-policy imports
    When aisdlc verify schemas, verify testing, and verify traceability execute
    Then all 13 arc42 artifact types validate against closed schemas in schemas/architecture/
    And dynamic coverage confirms test linkage, non-executable rationale, and component boundary fitness with zero violations

  @nominal
  Scenario: Legacy repositories without verification[] or architecture-boundaries remain backward-compatible
    Given an existing minimal arc42 repository whose ARCH-INTRO-*, CMP-*, and ADR-* files omit verification[] and architecture-boundaries
    When aisdlc verify schemas, verify testing, and verify traceability execute
    Then verification succeeds without requiring uninstantiated full arc42 sections or optional fields

  @invalid
  Scenario: Missing executable test linkage, blank non-executable rationale, zero-matched source-paths, or forbidden imports fail closed
    Given a repository with an architecture artifact containing an unlinked executable verification[] entry, a blank non-executable rationale, a zero-match source-paths glob, or a forbidden code-graph import
    When aisdlc verify testing or verify traceability executes
    Then the gate fails closed with deterministic actionable diagnostics citing the artifact ID, check or boundary rule, and workspace-relative POSIX path

@CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY @PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @security @privacy @gdpr @mitigation @automated
Feature: Confinement, ReDoS-Safe Glob Evaluation, Single-Parser YAML Integrity, and Privacy-Minimized Diagnostics
  @security @mitigation @invalid
  Scenario: Out-of-root paths, symlinks, .git targets, ReDoS globs, and poisoned YAML fail closed
    Given an instantiated arc42 artifact with a path traversal or symlink escape in verified-by-tests or architecture-boundaries, a pathological glob, or malformed/poisoned YAML frontmatter
    When aisdlc verify schemas, verify testing, or verify traceability executes
    Then the gate rejects the unsafe input fail-closed in bounded linear time without reading external files or mutating Object.prototype

  @privacy @gdpr @nominal
  Scenario: Architecture verification diagnostics, Markdown reports, and evidence emit only workspace-relative POSIX paths and bounded metadata
    Given a repository containing architecture verification failures alongside incidental emails, secrets, or host OS paths
    When aisdlc verify schemas, verify testing, and verify traceability report violations
    Then every emitted path is a repoRoot-relative POSIX path with zero host path prefixes, raw source snippets, secrets, or raw rationale prose leaked
