# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/changes/active/chg-083-pdac-v03-core/spec.md
# ID Requerimiento: SPEC-CHG-083-PDAC-V03-CORE
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@CHG-083-PDAC-V03-CORE @functional @automated @regression
Feature: PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy
  As a human engineer or AI agent operating AI-SDLC
  I want @aisdlc/core and @aisdlc/cli to enforce closed PDaC v1alpha2 schemas, RFC 0038 raw-LF SHA-256 digests, deterministic PRODUCT* and AISDLC* validators, explicit aisdlc pdac recite, and shrink-only v5 ratchet governance
  So that repository specifications validate deterministically across platforms without keyword heuristics, silent drift masking, or PII leakage

  @nominal
  Scenario: Repository validates cleanly under PDaC v0.3 core with native UC-083 artifacts and QR-aligned SEC-REQ and PRIV-REQ
    Given closed v1alpha2 product schemas and QR-aligned security/privacy schemas are installed and registered in Ajv2020
    And "aisdlc migrate" and "aisdlc pdac recite" align the 150 pre-existing artifacts and native "UC-083" model to raw-LF SHA-256 pins
    When "aisdlc verify all" executes on "feat/CHG-083-pdac-v03-core"
    Then all applicable "PRODUCT*" validators and "AISDLC001" through "AISDLC004" plus "AISDLC008" report 0 blocking errors
    And all 23 "SEC-REQ-*" and 2 "PRIV-REQ-*" artifacts pass with 0 PDaC errors and 0 "*-083-*" IDs appear in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Digest normalization, explicit recite isolation, bilingual headings, and shrink-only ratchet handle boundaries deterministically
    Given a repository fixture exhibiting "<boundary_case>"
    When "<cli_command>" executes
    Then the deterministic result matches "<expected_outcome>"

    Examples:
      | boundary_case                                                              | cli_command              | expected_outcome                                                        |
      | Windows CRLF and lone CR bytes in cited specification and .feature files   | aisdlc verify pdac       | raw-LF SHA-256 matches POSIX LF digest byte-for-byte                    |
      | stale downstream citation digest after legitimate upstream edit            | aisdlc check --fix       | stale citation pin is preserved untouched on disk                       |
      | stale downstream citation digest refreshed explicitly on working branch    | aisdlc pdac recite       | citation pin updates to exact raw-LF sha256:<64-lowercase-hex>          |
      | homogeneous Spanish artifact using exact closed ES "##" headings           | aisdlc verify pdac       | 0 PRODUCT009 and 0 AISDLC001 diagnostics emitted                        |
      | formalized legacy ID removed monotonically from pdac-v5-ratchet.json       | aisdlc verify pdac       | shrink-only ratchet check passes with reduced legacy count              |

  @invalid
  Scenario: Closed schema violations, mixed EN/ES headings, deadlocked lifecycles, or unratcheted prose verification fail closed
    Given an unratcheted fixture with mixed EN/ES headings, a non-terminal LC state lacking a path to a terminal, or missing scenario-ref
    When "aisdlc verify pdac --json" runs
    Then diagnostics are emitted in Unicode code-point order with RFC 6901 JSON Pointers and status code "1"

  @security @mitigation
  Scenario: Hostile YAML anchors, duplicate keys, protected-branch recite, ratchet expansion, and path traversal fail closed
    Given untrusted YAML containing anchors or duplicate keys, a mutating recite on "main", an expanded ratchet JSON, or a "../" recite target
    When the corresponding PDaC validator or CLI command executes
    Then execution fails closed with "PRODUCT001" or exit status "1" without mutating out-of-root or protected-branch files

  @privacy @gdpr
  Scenario: Diagnostics, verification evidence, and migration backup manifests exclude OS host paths and scalar author PII
    Given a repository under "/home/operator/repo" containing author identifier "dev@example.com" in frontmatter or revision history
    When "aisdlc verify pdac --json", "aisdlc pdac recite --dry-run --json", and "aisdlc migrate" execute
    Then outputs and ".backup/" manifests contain only repoRoot-relative POSIX paths and RFC 6901 pointers without "/home/operator" or "dev@example.com"
