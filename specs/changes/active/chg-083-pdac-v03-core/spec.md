---
id: SPEC-CHG-083-PDAC-V03-CORE
type: delivery-spec
change-id: CHG-083-PDAC-V03-CORE
title: "Delivery Specification: PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-083-PDAC-V03-CORE"
status: draft
profile: major
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-083-PDAC-V03-CORE"
  - "@automated"
  - "@regression"
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:3217620bcd71a3e36db23649450c4bb93e30ab56b8cebaf6acc9feae6031068a
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:177a22250f85a35f5aa0e48eccd057a8a504b399c95d30fd18f3f556c74891e1
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:119420e6340c13bb07a3c54f4896ef3d0391e4d6e5b314b53f346907d7e7f799
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:c9462b90cabfc71a6acdadbd7715d523498a4442edd0622ab6268503a4c21302
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:114b78fcea57e2f19aec9c061513ddd0fd772c32eed4b74719e0ff73a39a0509
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:e51848faa0eff0138e53e09fc207c34f163b9530a38db07369d5211d8aef56bf
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:e03427b177546dc97eae5777780bf82068eedb7e611b19e25ecfd238b97117a0
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:3cfb11690aef103c7e95b7689701ef6c70d1c2711f771d99718d700f212f6fad
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:4361de0b61fc44e616eddbcb1c1c5d5df9c6c214aa22e8b8807961688e3c059a
---

# Delivery Specification: CHG-083-PDAC-V03-CORE

## 1. End-to-End Delivery Acceptance Scenarios (BDD Gherkin)

```gherkin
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
```
