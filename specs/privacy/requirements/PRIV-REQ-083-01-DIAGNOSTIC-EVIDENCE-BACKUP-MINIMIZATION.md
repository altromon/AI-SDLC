---
id: PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
type: privacy-requirement
title: PDaC Diagnostic, Verification Evidence, and Migration Backup Data Minimization
status: draft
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
  - UC-001
verification:
  - scenario-ref: SB-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:64a99598f8919a0842d59e9ef43d0d9bc00282eb3c2efb7bc8de377891c7fc24
  - id: FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
    digest: sha256:e3930503b34c20b43628c2f2412649b4f96ebacb4f669e06c98b31fbbb8ae391
  - id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
    digest: sha256:6988348f23b9ddc98247df8ccc53c6895f71442af70377d2f7dca3e7e68aa2da
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:8a019d20c4d21f98c8715d60b7c18d79f1c477b896bacbf6c975ac0d27efe2f9
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:5663764749746170278ac7f334043c37ea9f7cc91f7a397a2509f36dce51cafe
  - id: SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
    digest: sha256:17ab6ee604103f3c0df57867f09c95a38137281c55c3dad73ee5c2290a255f51
  - id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
    digest: sha256:f18d556e4260664bf9b7ee63094b66aee762bbde2bd3741d2e7876ec03bc2a52
  - id: DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
    digest: sha256:f802c7cf88be4e4251e51bdf8bfc56e535c86280b4ee3ccfe61bb678d436b65d
  - id: PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION
    digest: sha256:e3e0a44d9d394c341cc846201114e2634da762b749f19cc53e01178081b61dc8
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
@PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION @privacy @gdpr @automated @regression @pdac-output-pii-minimization
Feature: PDaC Diagnostic, Verification Evidence, and Migration Backup Data Minimization
  As a Data Protection Officer (DPO)
  I want PDaC v0.3 diagnostics, evidence manifests, and migration backups to exclude operator identifiers
  So that host-path usernames and author names or emails never leak into CLI output, Git history, CI logs, or AI agent prompts

  @nominal
  Scenario: PDaC verification and recite outputs expose only repoRoot-relative POSIX paths
    Given a repository checked out at host path "/home/operator/work/ai-sdlc"
    And a specification whose revision history contains the author "Dev Example <dev@example.com>"
    When "aisdlc verify pdac --json" and "aisdlc pdac recite --dry-run --json" run against the repository
    Then every emitted "file" attribute is a repoRoot-relative POSIX path
    And no output contains "/home/operator", "Dev Example", or "dev@example.com"

  @boundary
  Scenario Outline: Minimization holds at every PDaC v0.3 output boundary
    Given a workspace containing "<input_condition>"
    When "<cli_operation>" executes against the workspace
    Then the result satisfies "<minimization_outcome>"

    Examples:
      | input_condition                                                   | cli_operation             | minimization_outcome                                                    |
      | frontmatter scalar "dev@example.com" violating the schema at /title | aisdlc verify pdac --json | PRODUCT002 reports pointer "/title" without echoing "dev@example.com"   |
      | invalid enum or pattern scalar "dev@example.com" in frontmatter     | aisdlc verify schemas     | schemas.ts reports field and structural rule without echoing err.data   |
      | Windows checkout under "C:\Users\operator\repo" with CRLF artifacts | aisdlc verify schemas     | diagnostics use relative POSIX paths without "C:\Users\operator"        |
      | migration of 1 legacy artifact authored by "dev@example.com"        | aisdlc migrate            | backup stays under gitignored ".backup/" and summary lists relative paths |
      | backup manifest written for a migrated artifact                     | aisdlc migrate            | manifest.json holds only relative path, sha256, and bytes per entry     |

  @invalid
  Scenario: Undeclared operator identity fields in verification evidence are rejected
    Given a "verification-evidence" manifest declaring the undeclared property "operator-email" with value "dev@example.com"
    When "aisdlc verify pdac --json" validates the manifest
    Then a "PRODUCT002" diagnostic is emitted at pointer "/operator-email" and the command exits with status "1"
    And the diagnostic output does not contain "dev@example.com"
```

---

## 4. Revision History

| Version | Date | Author / Agent | Change Description | Change Reference |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-01 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization control for PDaC v0.3 diagnostics, evidence, and migration backups | CHG-083 |
