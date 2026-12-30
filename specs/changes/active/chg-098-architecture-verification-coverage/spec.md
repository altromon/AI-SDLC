---
id: SPEC-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: delivery-spec
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
profile: minor
title: "Delivery Specification: Architecture Verification Coverage for Minimal and Full arc42"
version: "1.0.0"
schema-version: "1.0"
handoff: HOF-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
status: draft
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE"
  - "@automated"
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:fa3a9e26dd85b1234802d5a09e3501f35e338ae206b96f08b64c970bcfc8d484
    comment: Primary use case.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:fb76665beb93fa95165ebfb6e8df6d8fd1886450942fcf46cf18ee6b079fac75
    comment: Functional requirements (cited by ID).
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:51104b08a449370c886f0401ad44c9ab9d035c5a378c636094946b5c757387bc
    comment: Nominal structured behaviour.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:8d0f3d997a623e2b9a26dc1b80a012449e43f964f8a7fac6937b663bd25252d2
    comment: Fail-closed structured behaviour.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:c7aabb6b9419008bad6dd630ae5e3fc260549596c3a815aa685d2bfb53d996bc
    comment: Security confinement, ReDoS-safe globs, and gate integrity requirement.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:4b6c7acdd7b6a74c1a60191ee05e9e144966d44d551f3722af4b622278016cc5
    comment: Privacy workspace-relative diagnostics and data-minimization requirement.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:4d6c8fa8c6ece834260e9e632417dd05802b72551c21224af1050e3d0e7ca84c
    comment: Implementing architecture component.
---

# Delivery Specification: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Catalog Scope & Traceability

| Category | Canonical ID | Action | Scope Reference |
| :--- | :--- | :--- | :--- |
| Use Case | `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` | `ADDED` | `specs/product/uc-098-architecture-verification-coverage.md` |
| Domain Term | `TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE` | `ADDED` | `specs/product/term-098-architecture-verification-coverage.md` |
| Lifecycle | `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE` | `ADDED` | `specs/product/lc-098-architecture-verification-lifecycle.md` |
| Requirement | `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001` | `ADDED` | `specs/product/fr-098-architecture-verification-coverage-001.md` |
| Structured Behaviour | `SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE` | `ADDED` | `TR-098-PASS` (`specs/product/sb-098-nominal-architecture-verification-coverage.md`) |
| Structured Behaviour | `SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS` | `ADDED` | `TR-098-FAIL` (`specs/product/sb-098-fail-architecture-verification-gaps.md`) |
| Abuse Case | `ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS` | `ADDED` | `specs/security/abuse-cases/abuse-098-01-arch-verification-path-escape-redos-and-gate-bypass.md` |
| Security Requirement | `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY` | `ADDED` | `specs/security/requirements/sec-req-098-01-safe-arch-verification-confinement-and-boundary-integrity.md` |
| Privacy Requirement | `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION` | `ADDED` | `specs/privacy/requirements/priv-req-098-01-arch-verification-diagnostic-and-evidence-minimization.md` |
| Architecture Component | `CMP-083-PDAC-V03-ENGINE` | `MODIFIED` | `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` |

## 2. Functional Acceptance Scenarios (BDD Gherkin)

```gherkin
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
```

## 3. Security & Privacy Acceptance Scenarios

```gherkin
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
```
