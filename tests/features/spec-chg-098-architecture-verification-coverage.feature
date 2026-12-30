# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-098-architecture-verification-coverage/spec.md
# ID Requerimiento: SPEC-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
# Versión: 2.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
