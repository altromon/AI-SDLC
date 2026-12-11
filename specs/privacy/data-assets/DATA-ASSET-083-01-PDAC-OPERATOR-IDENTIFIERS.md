---
id: DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
type: data-asset
title: Operator Identifiers Incidentally Processed by PDaC v0.3 Verify, Recite, and Migrate
status: active
version: 0.1.0
schema-version: '1.0'
classification: confidential-pii
pii-categories:
  - identifiers
  - contact
  - telemetry-operator
data-subjects:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
  - ACT-PRODUCT-OWNER
fields:
  - name: os_username_in_host_path
    sensitivity: pii
    masking-strategy: redact
  - name: operator_author_name
    sensitivity: pii
    masking-strategy: redact
  - name: operator_author_email
    sensitivity: pii
    masking-strategy: redact
  - name: repo_relative_artifact_path
    sensitivity: internal
    masking-strategy: none
retention-period: session-only
erasure-method: hard-delete
owner-bounded-context: BC-AI-SDLC-GOVERNANCE
supersedes: null
superseded-by: null
---


<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
-->

# DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS: Operator Identifiers Incidentally Processed by PDaC v0.3 Verify, Recite, and Migrate

## 1. Data Asset Inventory & Purpose
`UC-083-PDAC-V03-CORE` does not collect personal data on purpose. While `aisdlc verify pdac`, `aisdlc verify schemas`, `aisdlc pdac recite`, and `aisdlc migrate` read repository artifacts, they incidentally handle identifiers of the natural persons operating or authoring the repository:
- **OS username embedded in absolute host paths** (e.g. `/home/<operator>/...`, `C:\Users\<operator>\...`) resolved from `repoRoot`, `process.cwd()`, or `fs.realpathSync`.
- **Author names and emails** present in pre-existing artifact content (revision-history tables, commit-trailer-like metadata, untrusted frontmatter scalars) that may be echoed by diagnostics or copied verbatim into migration backups.

No new personal data category is introduced: the asset is processed only in memory during a single CLI/MCP invocation, and the governing control (`PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION`) ensures it never reaches new output sinks (CLI text/`--json`, `verification-evidence` manifests, migration summaries, CI logs, or LLM prompts).

## 2. Field-Level Sensitivity & Masking Policy

| Field Name | Sensitivity | Masking / Pseudonymization Strategy | Allowed in Logs | Allowed in AI Prompts |
| :--- | :--- | :--- | :---: | :---: |
| `os_username_in_host_path` | `pii` | `redact` (normalize to `repoRoot`-relative POSIX path) | ❌ No | ❌ No |
| `operator_author_name` | `pii` | `redact` (never echoed by diagnostics) | ❌ No | ❌ No |
| `operator_author_email` | `pii` | `redact` (never echoed by diagnostics) | ❌ No | ❌ No |
| `repo_relative_artifact_path` | `internal` | `none` | ✅ Yes | ✅ Yes |

## 3. Storage Limitation & Right to Erasure (GDPR Art. 17)
- **Maximum Retention TTL**: `session-only` — identifiers exist only in process memory for the duration of one invocation; no PDaC v0.3 output persists them.
- **Erasure Mechanism**: `hard-delete` (process termination; local `.backup/migration-*` snapshots are removed by the operator with standard file deletion).
- **Special Categories (GDPR Art. 9)**: None. No biometric, health, or `RESTRICTED_SENSITIVE_PII` data; no profiling; no cross-border transfer.

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-01 | Privacy Officer (`agent-privacy-officer`) | Initial inventory of incidental operator identifiers for PDaC v0.3 core | CHG-083 |


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
