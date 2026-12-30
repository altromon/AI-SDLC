---
id: SPEC-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: delivery-spec
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
profile: major
title: "Delivery Specification: Breaking v7 Architecture Verification Coverage and Dedicated Gate 15 for Minimal and Full arc42"
version: "2.0.0"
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
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
    comment: Primary use case.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
    comment: Functional requirements (cited by ID).
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:6108e749fee87c78c576444bd64108ab2e45f1a752d366a3a98457e4d0ff0c5b
    comment: Nominal structured behaviour.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:dc4c699507613f0a337b81d326c596919019d8c6c3e3ae9644cda667f7860e42
    comment: Fail-closed structured behaviour.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:3dfe6c7d274812c412e7e742cafd19f1998b39e2e4e643818d50236af976ea44
    comment: Security confinement, ReDoS-safe globs, B6-R2 anti-masking, and gate integrity requirement.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:31a82e0c07ad9d6edce249eb9aaa1ff7ee5afb53e5d9bb5668a4512225956bd0
    comment: Privacy workspace-relative diagnostics, MCP minimization, and evidence minimization requirement.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:cf078664628b595b16ee6c8eeb8a2a2ba71e8b3c3ff32c967b1db4f135e4d056
    comment: Implementing architecture component.
  - id: ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
    digest: sha256:05a95968a934b4077b1512ce761d42cfe389607b07dbe163b2b447a464759618
    comment: Immutable breaking v7 ADR governing Gate 15, mandatory closed schemas, B6-R2 evidence contract, and manual v6-to-v7 migration guide.
---

# Delivery Specification: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Catalog Scope & Traceability (`profile: major`, SemVer `6.4.0 -> 7.0.0`)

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
| Architecture Decision | `ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS` | `ADDED` | `specs/architecture/ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS.md` |
| Architecture Component | `CMP-083-PDAC-V03-ENGINE` | `MODIFIED` | `specs/architecture/CMP-083-PDAC-V03-ENGINE.md` |

## 2. Functional Acceptance Scenarios (BDD Gherkin)

```gherkin
@CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001 @UC-098-ARCHITECTURE-VERIFICATION-COVERAGE @functional @automated
Feature: Breaking v7 Architecture Verification Coverage and Dedicated Gate 15 for Minimal and Full arc42
  As an ACT-HUMAN-ENGINEER
  I want all minimal and full arc42 artifacts to require closed schema-validated verification[] contracts and executable CMP-* architecture-boundaries enforced by Gate 8 and dedicated Gate 15
  So that architectural drift, legacy exemptions, anchored evidence masking, and coupling violations are blocked deterministically

  @nominal
  Scenario: Minimal and full arc42 artifacts with required verification[], linked tests, exact evidence, and compliant executable CMP boundaries pass Gate 8 and Gate 15
    Given a repository with instantiated minimal and/or full arc42 documents under architecture/, docs/architecture/, or specs/architecture/
    And every instantiated architecture document declares a required non-empty verification[] contract (executable entries linked to automated tests or .feature tags with active passing B6-R2 evidence in reports/verification-evidence.json, and non-runtime sections using kind non-executable with a non-empty rationale)
    And every executable CMP-* (service, dll, function) declares required architecture-boundaries whose source-paths match source files in fresh-disk code-graph with zero forbidden or out-of-policy imports
    When Gate 8 (aisdlc verify schemas) and dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture, standalone or orchestrated inside aisdlc verify all) execute
    Then Gate 8 validates all instantiated minimal and full arc42 artifacts against all 13 closed schemas with zero legacy exemptions
    And Gate 15 confirms test linkage, exact anchored or unanchored evidence, non-executable rationales, and component boundary fitness without duplicating execution inside Gate 2 (traceability) or Gate 4 (testing)

  @invalid
  Scenario: Missing verification[], legacy type adr, missing executable CMP boundaries, anchored partial-pass masking, blank rationale, zero-matched source-paths, or forbidden imports fail closed
    Given a repository exhibiting a breaking v7 schema omission (missing/empty verification[], legacy type adr, or missing architecture-boundaries on an executable CMP-*), an unlinked executable check, B6-R2 anchored partial-pass masking (anchor check-A without evidence for sibling check-B), a blank non-executable rationale, a zero-match source-paths glob, or a forbidden or out-of-policy code-graph import
    When Gate 8 (aisdlc verify schemas) or dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture, standalone or via aisdlc verify all) executes
    Then the gate fails closed with deterministic actionable diagnostics citing the artifact ID, check or boundary rule, and workspace-relative POSIX path
```

## 3. Security & Privacy Acceptance Scenarios

```gherkin
@CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE @SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY @PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @security @privacy @gdpr @mitigation @automated
Feature: Confinement, ReDoS-Safe Glob Evaluation, B6-R2 Anti-Masking, Single-Parser YAML Integrity, and Privacy-Minimized CLI/MCP Diagnostics
  @security @mitigation @invalid
  Scenario: Out-of-root paths, unconfined MCP roots, symlinks, .git targets, ReDoS globs, stale/truncated code-graph, and poisoned YAML fail closed
    Given an instantiated arc42 artifact or MCP verify_architecture call presenting a path traversal, unconfined MCP root, symlink escape, .git target, pathological glob, stale cache or MAX_INDEX_FILES truncation, or malformed/poisoned YAML frontmatter
    When Gate 8 (aisdlc verify schemas) or dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture, standalone or via aisdlc verify all) executes
    Then the gate rejects the unsafe input fail-closed in bounded linear time without reading external files, leaking raw caller paths, or mutating Object.prototype

  @privacy @gdpr @nominal
  Scenario: Gate 8, Gate 15 CLI/MCP responses, and B6-R2 closed verification evidence emit only workspace-relative POSIX paths and bounded metadata
    Given a repository containing architecture verification failures alongside incidental emails, secrets, or host OS paths
    When Gate 8 (aisdlc verify schemas), dedicated Gate 15 (aisdlc verify architecture or MCP verify_architecture), or aisdlc verify all reports violations
    Then every emitted path in CLI diagnostics, MCP verify_architecture responses, and reports/verification-evidence.json is a repoRoot-relative POSIX path with zero host path prefixes, raw assertConfinedPath err.message, raw js-yaml mark.snippet, source snippets, secrets, or raw rationale prose leaked
```
