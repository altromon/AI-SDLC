---
id: PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION
type: privacy-ropa
title: Record of Processing for Incidental Operator Identifiers in SDD/MCP, PDaC Artifact Graph, v5.0.0 Migration, and Post-Edit Guard
status: active
version: 0.1.0
schema-version: '1.0'
lawful-basis: legitimate-interests
special-category-condition: null
processing-purpose: Transient in-memory handling of local filesystem paths, legacy specification metadata, and runtime environment context during aisdlc migrate v5.0.0 backups and reports, PDaC artifact graph/inspector/traceability/context-packer/export outputs, MCP sdd_deposit responses, and guard-post-edit.cjs diagnostics, minimized so zero operator PII or absolute host paths leak into reports, logs, exports, or LLM prompts.
use-cases:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
data-assets:
  - DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS
data-subjects:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
retention-ttl: session-only
cross-border-transfer: false
transfer-safeguards: null
subprocessors: []
dpia-required: false
dpia-reference: null
supersedes: null
superseded-by: null
---


<!--
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS
    digest: sha256:06a08b04c510d108d28e0537bf968a62cad730ef25e76ec0a5e93799cd952e80
-->

# PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION: Record of Processing Activity (GDPR Art. 30)

## 1. Processing Activity Summary and Lawful Basis
- **Lawful Basis (GDPR Art. 6.1(f))**: `legitimate-interests` — engineers and CI runners operate the local AI-SDLC CLI, MCP server, migration tool, and IDE post-edit hook against their own repository checkouts; transient in-memory resolution of workspace paths is strictly necessary for deterministic PDaC v0.3 graph traversal, safe migration, and spec synchronization.
- **Purpose of Processing**: Execute `aisdlc migrate` v5.0.0 backups and reports, build PDaC v0.3 graph/inspector/traceability/context-packer/active-requirements outputs, return MCP `sdd_deposit` responses, and emit `scripts/guard-post-edit.cjs` reminders without persisting or leaking OS usernames, absolute host paths, Git author emails, or environment secrets into any output sink.

## 2. Linked Product and Data Artifacts

| Dimension | Artifact ID | Relationship |
| :--- | :--- | :--- |
| **Triggering Use Cases** | `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS` | Incidental processing across SDD/MCP, graph/traceability/export, v5.0.0 migration, and post-edit guard |
| **Data Assets Processed** | `DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS` | Host-path OS usernames, Git author emails, process environment secrets |
| **Data Subjects** | `ACT-HUMAN-ENGINEER`, `ACT-TECH-LEAD` | Natural persons operating or maintaining the repository |
| **Governing Privacy Control** | `PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION` (via `governs-ropa`) | Strict data minimization and host-path redaction across migration, graph/export, MCP, and guard outputs |

## 3. International Transfers, Subprocessors, and DPIA
- **Cross-Border Transfer Outside EEA**: `false` (local CLI, MCP stdio, and repository CI execution only; no external transmission of personal data).
- **Authorized Subprocessors**: None (`[]`).
- **DPIA (GDPR Art. 35)**: `dpia-required: false` — no GDPR Art. 9 special categories, no `RESTRICTED_SENSITIVE_PII`, no profiling, and no large-scale monitoring.

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial GDPR Art. 30 ROPA entry for CHG-085 SDD/MCP, graph/export, v5.0.0 migration, and post-edit guard | CHG-085 |


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de especificación | chg-085-sdd-graph-mcp-migrate-agents |
