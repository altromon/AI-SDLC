---
id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
type: security-requirement
title: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement
status: active
version: 0.1.0
schema-version: '1.0'
security-domain: authorization
mitigates-abuse-case:
  - ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE
compliance-references:
  - OWASP-ASVS-V1.14
  - OWASP-ASVS-V4.1
  - OWASP-ASVS-V12.3
  - CWE-22-Improper-Limitation-of-a-Pathname-to-a-Restricted-Directory
  - CWE-59-Improper-Link-Resolution-Before-File-Access
  - CWE-284-Improper-Access-Control
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@ratchet-fs-confinement'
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
  - id: ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE
    digest: sha256:53c86d83657d3b1cea417edc81c63d719f69f1c9e510b752a7913573d5cc990f
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:68e26e990190f46942b3eebd8d0073c394f79c480d4968fe1c359b8f13fe9540
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:db1257f5d2de2a5f214bf8f376f8a2f8a152cab93aacf8960069bb52c9decdb7
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:208421c6d7711df44740bb1be9df69faf12a8f64808547e10b923e1e21f956a0
-->

# SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement

## 1. Technical Control Statement
Transitional ratchet evaluation (`pdac-v5-ratchet.json`) and mutating PDaC CLI commands (`aisdlc migrate`, `aisdlc pdac recite`) MUST enforce strict anti-bypass authorization and filesystem jailing:
1. **Immutable Compiled `ReadonlySet` + Git-Base Subset + Gate 10 Guard (`CWE-284`, `BR-083-02`)**: `@aisdlc/core` MUST validate `pdac-v5-ratchet.json` against a closed schema (`AISDLC004` and `AISDLC008` keys only), verify every entry against an **immutable compiled `ReadonlySet<string>`** of the pre-`CHG-083` legacy IDs (`49` `UC-*` and `82` requirement IDs, zero `*-083-*` IDs), enforce **monotonic subset verification** ($E_{\text{curr}} \subseteq E_{\text{base}}$ per rule against the Git base revision of `pdac-v5-ratchet.json` when available so pruned IDs cannot re-enter), and register `pdac-v5-ratchet.json` in Gate 10 `progressive-friction.ts` (`PROTECTED_BYPASS_PATTERNS`).
2. **All-Ancestor `realpathSync` Walk & Explicit `.git/` Denylist (`CWE-22`, `CWE-59`)**: For every `[target]` argument, scanned Markdown/YAML path, backup destination, and two-step `<id.toLowerCase()>.md` rename path in `aisdlc migrate` and `aisdlc pdac recite`, `fs-jail` MUST walk and `fs.realpathSync`-resolve **all existing ancestor directories** down to the leaf (catching intermediate directory symlinks and Windows NTFS junctions before creating or renaming leaf files), confirm strict containment inside `realRoot = fs.realpathSync(repoRoot)` (`resolved === realRoot || resolved.startsWith(realRoot + path.sep)`), AND enforce an **explicit `.git/` denylist after `realpathSync`** so writes/renames can never target `.git/hooks/`, `.git/config`, or any `.git/` subpath.
3. **Strict Identifier Sanitization Before Filename Derivation**: Before deriving `<id.toLowerCase()>.md` during migration renames, the engine MUST validate `id` against `^[A-Z0-9]+(-[A-Z0-9]+)*$` so malicious frontmatter `id` strings containing `/`, `\`, `\0`, or `..` are rejected before any filesystem call.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE`, `UC-083-PDAC-V03-CORE`, `BR-083-02-MONOTONIC-RATCHET-INVARIANT`, `FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS`, `FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET`.
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-03-shrink-only-ratchet-and-fs-confinement.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: governance-access-control`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT @functional @automated @regression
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
