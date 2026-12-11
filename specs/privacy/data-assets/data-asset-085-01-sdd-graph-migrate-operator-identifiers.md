---
id: DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS
type: data-asset
title: Operator Identifiers and Host Metadata Incidentally Handled by SDD/MCP, PDaC Artifact Graph, v5.0.0 Migration, and Post-Edit Guard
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
fields:
  - name: os_username_in_host_path
    sensitivity: pii
    masking-strategy: redact
  - name: git_author_email
    sensitivity: pii
    masking-strategy: redact
  - name: process_env_secrets_and_tokens
    sensitivity: pii
    masking-strategy: redact
  - name: repo_relative_artifact_path
    sensitivity: internal
    masking-strategy: none
  - name: canonical_artifact_id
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
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
-->

# DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS: Operator Identifiers and Host Metadata Incidentally Handled by SDD/MCP, PDaC Artifact Graph, v5.0.0 Migration, and Post-Edit Guard

## 1. Data Asset Inventory and Purpose
`UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` does not intentionally collect personal data. During local or CI execution of `aisdlc migrate` v5.0.0, `dashboard-graph.ts`, `inspector/index.ts`, `traceability.ts`, `task-context-packer.ts`, `scripts/export-active-requirements.ts`, MCP `sdd_deposit`, and `scripts/guard-post-edit.cjs`, the runtime transiently encounters identifiers and host metadata belonging to natural persons operating the workstation or CI runner:
- **OS username embedded in absolute host paths** (e.g., `/Users/<name>/...`, `/home/<name>/...`, `C:\Users\<name>\...`) resolved from `repoRoot`, `process.cwd()`, backup directories, or hook payloads (`tool_input.Path`).
- **Git author or committer emails and operator identifiers** present in local Git configuration or legacy specification frontmatter/revision tables encountered during migration, graph traversal, or active-requirements export.
- **Environment variables, tokens, and credentials** present in `process.env` during CLI, MCP, or post-edit hook execution.

No personal data is persisted outside verbatim local gitignored backups. All incidental identifiers remain strictly in transient process memory and are excluded from migration reports, backup manifests, graph/inspector/traceability/context-packer/export outputs, MCP `sdd_deposit` responses, and `guard-post-edit.cjs` diagnostics under `PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION`.

## 2. Field-Level Sensitivity and Masking Policy

| Field Name | Sensitivity | Masking / Pseudonymization Strategy | Allowed in Logs | Allowed in AI Prompts |
| :--- | :--- | :--- | :---: | :---: |
| `os_username_in_host_path` | `pii` | `redact` (normalize to `repoRoot`-relative POSIX path) | No | No |
| `git_author_email` | `pii` | `redact` (omit from reports, MCP responses, and exports) | No | No |
| `process_env_secrets_and_tokens` | `pii` | `redact` (never serialize `process.env` or tokens) | No | No |
| `repo_relative_artifact_path` | `internal` | `none` | Yes | Yes |
| `canonical_artifact_id` | `internal` | `none` | Yes | Yes |

## 3. Storage Limitation and Right to Erasure (GDPR Art. 17)
- **Maximum Retention TTL**: `session-only` — incidental identifiers exist only in transient process memory during a single CLI, MCP, or hook invocation; automatic `TERM-085-V5-MIGRATION-BACKUP` directories remain strictly local and gitignored inside `repoRoot` and are deleted by the operator once rollback is no longer needed.
- **Erasure Mechanism**: `hard-delete` (process termination releases all in-memory buffers; local `.backup/` snapshots are removed via filesystem deletion without entering Git history).
- **Special Categories (GDPR Art. 9)**: None. Zero `RESTRICTED_SENSITIVE_PII`, zero profiling, and zero cross-border transfers.

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial inventory of incidental operator identifiers and host metadata for CHG-085 | CHG-085 |


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de especificación | chg-085-sdd-graph-mcp-migrate-agents |
