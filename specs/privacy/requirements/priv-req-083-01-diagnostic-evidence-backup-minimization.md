---
id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
type: privacy-requirement
title: PDaC Diagnostic, Verification Evidence, and Migration Backup Data Minimization
status: active
version: 0.1.0
schema-version: '1.0'
privacy-principle: data-minimization
linddun-category: disclosure-of-information
governs-ropa:
  - PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION
protects-data-assets:
  - DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
compliance-references:
  - GDPR-Art-5-1-c-Data-Minimization
  - GDPR-Art-25-Privacy-by-Design-and-Default
  - GDPR-Art-30-ROPA
  - LOPDGDD-Title-V-Privacy-by-Design
  - ISO-27701-A.7.4
acceptance-format: gherkin
cucumber-tags:
  - '@PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION'
  - '@privacy'
  - '@gdpr'
  - '@automated'
  - '@regression'
  - '@pdac-output-pii-minimization'
supersedes: null
superseded-by: null
quality-attribute: privacy
applies-to:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-083-PDAC-VALIDATION
---


<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:37c00f04feeead7b541430e6e5088d663a10d089edb1176a7d015f95966a8216
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:07819185001f83cfb56833d30c29a2e38259cd18d45b71ca4329946c6a5ff09e
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:db1257f5d2de2a5f214bf8f376f8a2f8a152cab93aacf8960069bb52c9decdb7
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:208421c6d7711df44740bb1be9df69faf12a8f64808547e10b923e1e21f956a0
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:15aa0da8791c89db9a0303d7af91d2eba6bc949360804ed317a2413dba072b7f
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:2e8d0cd8c91f67f42899d4f9104b83992bdd2355e1d939532c9a68c3eb3e95f1
  - id: DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
    digest: sha256:7afdac3501e805ed2a9d850888158eb8593dfca165b7020c5db3119138754cf1
  - id: PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION
    digest: sha256:bf65d6d5f7ca6795357a82eb811128ee9821848e971f707e2ce2b82e6123feaf
-->

# PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION: PDaC Diagnostic, Verification Evidence, and Migration Backup Data Minimization

## 1. Technical Privacy Control Statement
`@aisdlc/core`, `@aisdlc/cli`, and the MCP tools wrapping them MUST enforce GDPR Art. 5(1)(c) / Art. 25 and `privacy-policy.yaml` (`CONFIDENTIAL_PII`: `allow_in_logs: false`, `allow_in_llm_prompts: false`) for `DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS` across every PDaC v0.3 output surface introduced by `UC-083-PDAC-V03-CORE`:
1. **Host-Path Redaction in Diagnostics and Summaries**: Text and `--json` / `--format json` outputs of `aisdlc verify pdac`, `aisdlc verify schemas`, `aisdlc pdac recite`, and `aisdlc migrate` (including `PRODUCT001`–`113`, `AISDLC001`–`004`, `AISDLC008` diagnostics, recite/migrate summaries, and the reported backup location) MUST express every path as a `repoRoot`-relative POSIX path. Absolute host prefixes revealing an OS username (`/home/<operator>/`, `/Users/<operator>/`, `C:\Users\<operator>\`) MUST NOT appear.
2. **No Raw-Value Echo of Author Identifiers**: Schema/YAML diagnostics (`PRODUCT001`, `PRODUCT002`, `PRODUCT050`) and general schema verification across BOTH `packages/core/src/pdac/schema-registry.ts` AND `packages/core/src/verifiers/schemas.ts` (`KEYWORD_FORMATTERS.enum` and `KEYWORD_FORMATTERS.pattern`) MUST NOT interpolate raw `err.data` scalar values into diagnostic messages, reporting only RFC 6901 JSON Pointer `field` paths and structural expectations (such as `allowedValues` or `pattern`) so author names, author emails, or other incidental identifiers in artifact content never reach CI logs or LLM prompt contexts.
3. **Closed Evidence Schemas**: `verification-evidence.schema.json` MUST keep `additionalProperties: false` so undeclared operator fields (e.g. `operator-email`, `executed-by-email`, `runner-host`) are rejected with `PRODUCT002` instead of being persisted in evidence manifests.
4. **Local Gitignored Backup Confinement**: `aisdlc migrate` backups MUST remain verbatim (rollback integrity) but confined to the gitignored `.backup/migration-*` directory inside `repoRoot` (ensured before creation, `SEC-REQ-083-03` fs-jail), with `manifest.json` recording only relative paths, digests, and byte counts — never author identifiers or absolute host paths — and MUST never be staged, committed, or exported.

## 2. LINDDUN Assessment, GDPR Art. 30 / DPIA Determination & Step 5 Self-Migration Contract
- **LINDDUN Threat Disposition**:
  - **Disclosure of Information (Mitigated)**: Controls 1–4 prevent operator identifiers from reaching CLI/JSON output, evidence manifests, Git history, CI logs, and LLM prompts.
  - **Identifiability (Mitigated)**: Host-path redaction removes the OS username that links CI logs or shared reports to a specific engineer.
  - **Linkability, Non-Repudiation, Detectability, Unawareness, Non-Compliance (Not Applicable)**: No tracking, profiling, cross-session correlation, or end-user data; processing is transient and recorded in `PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`.
- **GDPR Art. 30 / Art. 35 Determination**:
  - **Personal Data Asset**: `DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS` (`confidential-pii`, `session-only`, `hard-delete`).
  - **Record of Processing**: `PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION` (`legitimate-interests`, no subprocessors, no cross-border transfer).
  - **Special Category / High Risk**: Zero GDPR Art. 9 categories, zero `RESTRICTED_SENSITIVE_PII`, zero profiling → `dpia-required: false`.
- **Upstream Traceability (Canonical IDs; Cryptographic Digests Maintained Strictly in `<!-- citations: ... -->`)**:
  - `UC-083-PDAC-V03-CORE`, `FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY`, `FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS`, `FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS`, `FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET`, `SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING`, `SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT`, `DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, and `PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`.
- **Step 5 Self-Migration to `QR`-Aligned `PRIV-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `privacy/requirements/priv-req-083-01-diagnostic-evidence-backup-minimization.md` conforming to the closed `QR`-aligned `schemas/privacy/privacy-req.schema.json` with `quality-attribute: privacy-data-minimization`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing the `SB-083-*` scenarios that exercise controls 1–4, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings, validating natively outside `pdac-v5-ratchet.json` (never added to the ratchet).

## 3. Privacy Verification Criteria in Gherkin Format

```gherkin
@PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION @functional @automated @regression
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

---

## 4. Revision History

| Version | Date | Author / Agent | Change Description | Change Reference |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-01 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization control for PDaC v0.3 diagnostics, evidence, and migration backups | CHG-083 |


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
