---
id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
type: security-requirement
title: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys
status: active
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.5
  - OWASP-ASVS-V13.2
  - CWE-776-Improper-Restriction-of-Recursive-Entity-References
  - CWE-502-Deserialization-of-Untrusted-Data
  - CWE-1321-Prototype-Pollution
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@yaml-parser-hardening'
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
  - id: ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS
    digest: sha256:47926a890f1eda1949647d7d2457bbb817127a03e47b9c99374a32badd40e4c9
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:37c00f04feeead7b541430e6e5088d663a10d089edb1176a7d015f95966a8216
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:07819185001f83cfb56833d30c29a2e38259cd18d45b71ca4329946c6a5ff09e
-->

# SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING: Fail-Closed YAML Frontmatter and Sidecar Parsing Without Anchors or Duplicate Keys

## 1. Technical Control Statement
All YAML parsing of Markdown specification frontmatters, `citation-sidecar` YAML documents, `verification-evidence` manifests, and PDaC configuration files in `@aisdlc/core` MUST enforce fail-closed structural hardening:
1. **Scalar/Comment-Aware Pre-Lexer Before `yaml.load` (`CWE-776`, `CWE-502`)**: After enforcing the `<= 256 KiB` byte bound and **before** invoking `yaml.load(..., { schema: yaml.JSON_SCHEMA })`, a YAML-scalar/comment-aware pre-lexer MUST scan the raw YAML slice and reject structural `&anchor`, `*alias`, `!tag` / `!!tag`, and unquoted `<<:` merge keys with deterministic `PRODUCT001` (`error`). This blocks sub-256 KiB exponential alias bombs prior to expansion while permitting literal `&`, `*`, `!`, and `<<:` characters inside single-quoted (`'...'`) strings, double-quoted (`"..."`) strings, block scalars (`|`, `>`), and `#` comments.
2. **Duplicate-Key & Prototype-Pollution Rejection (`CWE-1389`, `CWE-1321`)**: Duplicate mapping keys at root or nested object levels (e.g., two `status`, `type`, `citations`, or `verification` entries) and prototype-polluting property names (`__proto__`, `constructor`, `prototype`) MUST be rejected fail-closed (`PRODUCT001` / `PRODUCT002`) before schema evaluation.
3. **Shared Single-Parser Helper Across All Verifiers**: The hardened frontmatter/YAML parser MUST be shared across `schemas.ts`, `pdac-graph.ts`, `traceability.ts`, `duplicates.ts`, `testing-coverage.ts`, and `progressive-friction.ts` so every verifier reads the exact same validated parse object rather than permissive `yaml.load` calls or divergent regex line splitters.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS`, `UC-083-PDAC-V03-CORE`, `FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY`, `FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS`.
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-01-safe-yaml-frontmatter-parsing.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: security-input-validation`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING @functional @automated @regression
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
