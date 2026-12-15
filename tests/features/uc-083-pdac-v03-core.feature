# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/uc-083-pdac-v03-core.md
# ID Requerimiento: UC-083-PDAC-V03-CORE
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@UC-083-PDAC-V03-CORE @automated @regression
Feature: Deterministic PDaC v0.3 Core Validation, Bilingual Contracts, and QR Security-Privacy Parity
  As a human engineer or AI agent operating AI-SDLC
  I want deterministic PDaC v0.3 schemas, raw-LF SHA-256 digests, 50 non-OpenSpec PRODUCT* validators, and AISDLC001-004/008 policies enforced in verify:all
  So that product, security, and privacy specifications cannot drift or rely on keyword heuristics

  @nominal
  Scenario: Repository validates cleanly under PDaC v0.3 core with native UC-083 model and zero SEC-REQ or PRIV-REQ errors
    Given "schemas/product/" installs the closed PDaC v1alpha2 schemas and "security-req.schema.json" plus "privacy-req.schema.json" follow the QR contract
    And "aisdlc migrate" and "aisdlc pdac recite" align repository artifacts to raw-LF SHA-256 digests and homogeneous bilingual headings
    And "UC-083-PDAC-V03-CORE" is modeled natively with "TERM-083-*", "LC-083-*", and "SB-083-*" outside "pdac-v5-ratchet.json"
    When "aisdlc verify all" executes on "feat/v5-pdac-deterministic-validation"
    Then all 50 non-OpenSpec "PRODUCT*" validators and "AISDLC001" through "AISDLC004" plus "AISDLC008" report 0 blocking errors
    And all 25 root "SEC-REQ-*" and 3 root "PRIV-REQ-*" artifacts pass verification with 0 PDaC errors

  @boundary
  Scenario Outline: Explicit recite command and shrink-only v5 ratchet handle boundary transitions deterministically
    Given a workspace state with "<boundary_condition>"
    When "<command>" runs against the repository
    Then the verifier produces "<expected_outcome>"

    Examples:
      | boundary_condition                                                     | command              | expected_outcome                                                              |
      | CRLF and lone CR line endings in cited Markdown artifact               | aisdlc verify pdac   | raw-LF byte SHA-256 matches POSIX LF digest identically                       |
      | stale citation digest after legitimate upstream spec edit              | aisdlc check --fix   | digest is not silently rewritten and stale status remains visible             |
      | stale citation digest refreshed explicitly by operator                 | aisdlc pdac recite   | downstream YAML citation digest updates to exact raw-LF sha256:<64-hex>       |
      | legacy UC formalized in follow-up increment and removed from ratchet   | aisdlc verify all    | ratchet shrinks monotonically and blocks re-addition of the formalized ID     |

  @invalid
  Scenario: Violations of closed schemas, mixed bilingual headings, lifecycle deadlocks, or unratcheted missing scenario-ref block verification
    Given an unratcheted product model containing mixed EN/ES headings, a deadlocked LC state, or a missing "[FAIL-j -> PRE-k | BR-*]" mapping
    When "aisdlc verify pdac --json" executes
    Then deterministic diagnostics are emitted in Unicode code-point order with RFC 6901 JSON Pointers where applicable
    And the command exits with non-zero status "1"
