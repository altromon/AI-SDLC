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
pdac-scope: cited
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:01752f3e183b8498da37f0501768f07ac34308654641a425c7cc7b891a8edd22
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:9f0732cdcf0d50264fdc7e45e724aaaca9a0a45651a19e728a71d3ade0c53281
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:e0a0dace2dd09bc5ca5fae88aa2e53f35190cb862e921bc75045469a62c6873a
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:cb2d23983e2bfe60342a04081e5cb7188c35e4e875f5f65cca8f8de5b8f46e7b
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:0919651d26cc858483d654e69f29703bc6021c59e270aec74de163f528e9715a
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:f01639036ddee2fc3290070ce86da7652d946238fc394d1e9628409daf306090
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:5ad8ea84596bcd80f4728d0bd7071182601b4ac1e284b8480fd6db809d115053
  - id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
    digest: sha256:dffb12bb67a98abdf14c0261cfe7514304b6d8f13ba0a3210f6dc41c63337070
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:10cd9ba31ee53abc42207cdfa47e0d6a86984cfa9e0d388ade7406c64e11079f
  - id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
    digest: sha256:f3ae73eb5af5977754d784d791be1b632cc324c22eb25e561a3d6666cc544a53
---

# Delivery Specification: CHG-083-PDAC-V03-CORE

## 1. End-to-End Delivery Acceptance Scenarios (BDD Gherkin)

```gherkin
@CHG-083-PDAC-V03-CORE @functional @automated @regression
Feature: PDaC v0.3 Deterministic Core, Closed Schemas, Bilingualism, and QR-Aligned Security/Privacy
  As a human engineer or AI agent operating AI-SDLC
  I want @aisdlc/core, @aisdlc/cli, and @aisdlc/mcp to enforce closed PDaC v1alpha2 schemas, RFC 0038 raw-LF SHA-256 digests, all 50 non-OpenSpec PRODUCT* validators, AISDLC001-004/008 policies, explicit aisdlc pdac recite, and immutable shrink-only v5 ratchet governance
  So that repository and example specifications validate deterministically across platforms without keyword heuristics, silent drift masking, or PII leakage

  @nominal
  Scenario: Root repository and sentinel-core example validate cleanly under PDaC v0.3 core with native UC-083 artifacts and QR-aligned SEC-REQ and PRIV-REQ
    Given closed v1alpha2 product schemas, task-plan schema mapping, and QR-aligned security/privacy schemas are installed and registered in Ajv2020
    And "aisdlc migrate" and "aisdlc pdac recite" align the 138 pre-existing root artifacts, 8 "examples/sentinel-core/" artifacts, and native "UC-083" model to raw-LF SHA-256 pins
    When "aisdlc verify all" and "pnpm run verify:example" execute on "feat/CHG-083-pdac-v03-core"
    Then all 50 non-OpenSpec "PRODUCT*" validators and "AISDLC001" through "AISDLC004" plus "AISDLC008" report 0 blocking errors
    And all 25 root "SEC-REQ-*", 3 root "PRIV-REQ-*", and 1 example "SEC-REQ-*" pass with 0 PDaC errors and 0 "*-083-*" IDs appear in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Digest normalization, CLI/MCP recite isolation, bilingual headings, and shrink-only ratchet handle boundaries deterministically
    Given a repository fixture exhibiting "<boundary_case>"
    When "<invoked_surface>" executes
    Then the deterministic result matches "<expected_outcome>"

    Examples:
      | boundary_case                                                              | invoked_surface              | expected_outcome                                                        |
      | Windows CRLF and lone CR bytes in cited specification and .feature files   | aisdlc verify pdac           | raw-LF SHA-256 matches POSIX LF digest byte-for-byte                    |
      | stale downstream citation digest after legitimate upstream edit            | aisdlc check --fix / sdd_check_fix | stale citation pin is preserved untouched on disk                 |
      | stale downstream citation digest refreshed explicitly on named branch      | aisdlc pdac recite           | citation pin updates to exact raw-LF sha256:<64-lowercase-hex>          |
      | homogeneous Spanish artifact using exact closed ES "##" headings           | aisdlc verify pdac           | 0 PRODUCT009 and 0 AISDLC001 diagnostics emitted                        |
      | formalized legacy ID removed monotonically from pdac-v5-ratchet.json       | aisdlc verify pdac           | shrink-only ReadonlySet and Git-base subset check pass                  |

  @invalid
  Scenario: Closed schema violations, mixed EN/ES headings, deadlocked lifecycles, or unratcheted prose verification fail closed
    Given an unratcheted fixture with mixed EN/ES headings, a non-terminal LC state lacking a path to a terminal, or missing scenario-ref
    When "aisdlc verify pdac --json" runs
    Then diagnostics are emitted in Unicode code-point order with RFC 6901 JSON Pointers and status code "1"

  @security @mitigation
  Scenario: Pre-lexed YAML bombs, duplicate keys, protected or detached-HEAD recite, ratchet expansion, and ancestor/git path escapes fail closed
    Given untrusted YAML with structural anchors or duplicate keys, a mutating recite on "main" or detached HEAD, an expanded ratchet JSON, or an ancestor symlink or ".git/" target
    When the corresponding PDaC validator, CLI command, or MCP tool executes
    Then execution fails closed before alias expansion or write with "PRODUCT001" or exit status "1" and modifies zero unauthorized files

  @privacy @gdpr
  Scenario: Diagnostics, general schema verification, verification evidence, and migration backup manifests exclude OS host paths and scalar author PII
    Given a repository under "/home/operator/repo" containing author identifier "dev@example.com" in invalid frontmatter scalars or revision history
    When "aisdlc verify pdac --json", "aisdlc verify schemas", "aisdlc pdac recite --dry-run --json", and "aisdlc migrate" execute
    Then outputs and ".backup/" manifests contain only repoRoot-relative POSIX paths and RFC 6901 pointers without "/home/operator" or "dev@example.com"
```
