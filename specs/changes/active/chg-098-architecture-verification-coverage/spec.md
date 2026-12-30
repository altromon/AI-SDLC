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
    digest: sha256:d73577b136fc2c15202553f00c3e7205759eaf3f4412d0e11c23cafc88850291
    comment: Primary use case.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:2a25854e19ca202d569b9f9b993caf371c3984fb584a2b924d7b693e11c5b92c
    comment: Functional requirements (cited by ID).
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:75718e15d89424a1ec806a2e56fd73ec82fe7a071b30ae4107b0da501a28fde8
    comment: Nominal structured behaviour.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:d3ae04e8d7f5b58795fcfa4cac3c7e30cd14c3aa3c5717b2a66397157f9ea37e
    comment: Fail-closed structured behaviour.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:140fe443f7c265089e412cb98d6e18a461b7e2f5b27f93c7596490962659fa8a
    comment: Security confinement, ReDoS-safe globs, and gate integrity requirement.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:bb6b2fdabb4e1b2408790569ee2d704995bdb4f695d93fbfc5d6b67ebb1232b1
    comment: Privacy workspace-relative diagnostics and data-minimization requirement.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:dc96929057dcbbbd750a2ad80b3aad08973accc1ff4870acd614bda8bb984246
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
    Given a repository with instantiated minimal and full arc42 documents under docs/architecture/ or specs/architecture/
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
