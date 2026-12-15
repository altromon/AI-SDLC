---
id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
type: security-requirement
title: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard
status: active
version: 0.1.0
schema-version: '1.0'
security-domain: cryptography
mitigates-abuse-case:
  - ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING
compliance-references:
  - OWASP-ASVS-V6.2
  - OWASP-ASVS-V7.2
  - OWASP-ASVS-V10.3
  - CWE-345-Insufficient-Verification-of-Data-Authenticity
  - CWE-328-Use-of-Weak-Hash
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@cryptographic-recite-guard'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-083-PDAC-VALIDATION
---


<!--
citations:
  - id: ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING
    digest: sha256:9c6ee7a6b60a307148157ba0ac6dd0d572a135d2f8f689788a67b7342c97dc23
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:2d182f09e89ea600a55ae2bdb42859e1fe4bf91cf6ce079d6f090cfac7194e47
-->

# SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard

## 1. Technical Control Statement
Cryptographic citation pinning and `.feature` attestation across `@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp` MUST prevent silent drift masking, section-stripping hash evasion, and unauthorized baseline mutation:
1. **Unstripped Full-File Raw-LF SHA-256 (`CWE-345`, `CWE-328`)**: Both `pdac-graph.ts` and `bdd-runner.ts` MUST compute `sha256:<64-lowercase-hex>` digests over complete raw file bytes after normalizing only CRLF (`0x0D 0x0A`) and lone CR (`0x0D`) to LF (`0x0A`) in lossless 1:1 byte space (`latin1`), without stripping `Revision History` sections, BOMs, or trailing whitespace and without accepting legacy dual `digest`/`rawDigest` fallbacks.
2. **CLI + MCP Parity Against Silent Digest Refresh**: BOTH `@aisdlc/cli` (`aisdlc check --fix`) AND `@aisdlc/mcp` (`sdd_check_fix`, plus `verify_pdac` without unguarded `autoSync`) MUST prohibit silent citation digest rewriting; any byte edit to an upstream cited artifact MUST leave downstream citations stale (`PRODUCT061`) and block `aisdlc verify all` until an operator explicitly invokes the recite workflow (`aisdlc pdac recite`).
3. **Strict Digest Format & Fail-Closed Branch/Detached-HEAD Guard**: Citation `digest` fields MUST match `^sha256:[0-9a-f]{64}$` (`PRODUCT002`/`PRODUCT060`), and mutating `aisdlc pdac recite` (unless `--dry-run`) MUST resolve the active symbolic Git ref directly and fail closed with exit code `1` before modifying any file when `HEAD` is on `main`, `master`, `release/*`, **or in a detached or unknown `HEAD` state**, with **zero CLI or programmatic `branchOverride` backdoor**.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING`, `UC-083-PDAC-V03-CORE`, `FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE`.
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-02-raw-lf-digest-and-explicit-recite-guard.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: cryptographic-integrity`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD @functional @automated @regression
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


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
