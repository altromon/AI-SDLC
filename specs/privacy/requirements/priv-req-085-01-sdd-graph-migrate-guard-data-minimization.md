---
id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
type: privacy-requirement
title: Data Minimization and Zero Host-Path or PII Leakage Across v5.0.0 Migration, PDaC Artifact Graph, MCP sdd_deposit, and Post-Edit Guard
status: draft
version: 0.1.0
schema-version: '1.0'
privacy-principle: data-minimization
linddun-category: disclosure-of-information
governs-ropa:
  - PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION
protects-data-assets:
  - DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS
compliance-references:
  - GDPR-Art-5-1-c-Data-Minimization
  - GDPR-Art-25-Privacy-by-Design-and-Default
  - GDPR-Art-30-ROPA
  - LOPDGDD-Title-V-Privacy-by-Design
  - ISO-27701-A.7.4
acceptance-format: gherkin
cucumber-tags:
  - '@PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION'
  - '@privacy'
  - '@gdpr'
  - '@automated'
  - '@regression'
  - '@sdd-graph-migrate-pii-minimization'
supersedes: null
superseded-by: null
quality-attribute: privacy
applies-to:
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - LC-085-PDAC-V5-MIGRATION-LIFECYCLE
verification:
  - scenario-ref: SB-085-NOMINAL-SDD-GRAPH-MIGRATE-SYNC
  - scenario-ref: SB-085-FAIL-1-SDD-PROMOTION-AND-GHERKIN-GUARD
  - scenario-ref: SB-085-FAIL-2-GRAPH-TRACEABILITY-AND-EXPORT-GAPS
  - scenario-ref: SB-085-FAIL-3-MIGRATE-V5-BACKUP-AND-RENAME-FAILURE
  - scenario-ref: SB-085-FAIL-4-AGENT-SKILL-DRIFT-AND-GUARD-FAILURE
uses-terms:
  - TERM-085-PDAC-ARTIFACT-GRAPH
  - TERM-085-V5-MIGRATION-BACKUP
---

<!--
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:9ab42b2729ff460716ff575a6bc8cce3497bde69b7a64e62dbd841a5ec18fba0
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:03d659a567bb22632de671d062130e54b3ae3c8437b84ef30e2bdee6aa9bebc8
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:d1526b123142fff136464eec33ce70d827777d8a68777717b5bd6b971a1784e9
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:552c89eff8d763e8b9092e80737b0b348fe7dc73f00587dda51bbb895aa727be
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:5058ddbfc438711443f98b2baaecd347cacaa38012d664ae2f487494b4c51c34
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:f7d25a667ca75de9864bd2f278033a881ed3c3d61116fb283a375e1c63c1e67b
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:54610e5c1c9e6e862d71dccbc6ae795e9f8a47f3078f88b8fe1e696a84e20aaa
  - id: DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS
    digest: sha256:5d225b3ec4dbd36ae594543958e0965e838a69c3a6e556ec5e3af1f346e8e8dc
  - id: PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION
    digest: sha256:eddabe8e2e5624f73dc7dbe6e2d6c90ce41561fe571ba706b835c86fe2fb196b
-->

# PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION: Data Minimization and Zero Host-Path or PII Leakage Across v5.0.0 Migration, PDaC Artifact Graph, MCP sdd_deposit, and Post-Edit Guard

## 1. Technical Privacy Control Statement
`@aisdlc/core`, `@aisdlc/cli`, `@aisdlc/mcp`, `scripts/export-active-requirements.ts`, and `scripts/guard-post-edit.cjs` MUST enforce GDPR Art. 5(1)(c) / Art. 25 and `privacy-policy.yaml` (`CONFIDENTIAL_PII`: `allow_in_logs: false`, `allow_in_llm_prompts: false`) for `DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS` across every surface modified by `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`:
1. **`aisdlc migrate` v5.0.0 Automatic Backup Directories and Migration Reports**:
   - Automatic `TERM-085-V5-MIGRATION-BACKUP` snapshots MUST be written exclusively inside a local, gitignored `.backup/` directory confined within `repoRoot` (`SEC-REQ-085-01`) and MUST never be staged, committed, or exported.
   - Backup manifests and CLI/JSON migration reports (including rename summaries, stripped legacy `D2` key reports, and `MIGRATION-FAILED` diagnostics) MUST express every file or backup location as a `repoRoot`-relative POSIX path and MUST NEVER emit absolute host prefixes (`/Users/<name>/`, `/home/<name>/`, `C:\Users\<name>\`), OS usernames, Git author emails, `process.env` secrets, or raw scalar PII values from stripped legacy frontmatter fields.
2. **PDaC Artifact Graph, Inspector, Traceability, Task Context Packer, and Active Requirements Export Outputs**:
   - `packages/core/src/reporters/dashboard-graph.ts`, `packages/core/src/inspector/index.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/code-graph/task-context-packer.ts`, and `scripts/export-active-requirements.ts` MUST emit only `repoRoot`-relative POSIX paths and canonical PDaC v0.3 artifact metadata (`TERM-*`, `LC-*`, `SB-*`, `CON-*`, `FR-*`, `QR-*`, `UC-*`, `BR-*`, `SEC-REQ-*`, `PRIV-REQ-*`).
   - Cytoscape graph JSON/HTML reports, `aisdlc inspect` outputs, `aisdlc verify traceability` diagnostics, `aisdlc context pack` (`get_task_context`) LLM prompt payloads, and bilingual `en`/`es` active-requirements exports MUST NEVER leak absolute workstation paths, OS usernames, Git author emails, or `process.env` credentials.
3. **MCP `sdd_deposit` Responses and `scripts/guard-post-edit.cjs` Diagnostics**:
   - `sdd_deposit` (`packages/mcp/src/tools/lifecycle.ts`) success and error responses MUST return only `repoRoot`-relative POSIX paths, canonical artifact IDs, and structural validation messages — never absolute host paths, OS usernames, stack traces containing home directories, Git author emails, or environment variables.
   - `scripts/guard-post-edit.cjs` MUST normalize `tool_input.Path` to a `repoRoot`-relative POSIX path before emitting any reminder or diagnostic message, MUST NOT echo out-of-workspace absolute host paths or OS usernames, and MUST NEVER dump `process.env` or raw file content into hook output.

## 2. LINDDUN Assessment, GDPR Art. 30 / DPIA Determination, and Upstream Traceability
- **LINDDUN Threat Disposition**:
  - **Disclosure of Information (Mitigated)**: Controls 1–3 prevent OS usernames in absolute host paths, Git author emails, stripped legacy scalar PII, and environment secrets from leaking into v5.0.0 migration reports, backup manifests, Cytoscape HTML/JSON dashboards, inspector/traceability diagnostics, task context packs fed to LLMs, active-requirements exports, MCP `sdd_deposit` responses, and `guard-post-edit.cjs` outputs.
  - **Identifiability (Mitigated)**: Normalizing all emitted paths to `repoRoot`-relative POSIX strings and omitting Git author metadata ensures shared CI artifacts, dashboards, exports, and MCP/hook payloads cannot be linked to a workstation operator's OS account or personal email.
  - **Linkability, Non-Repudiation, Detectability, Unawareness, Non-Compliance (Not Applicable)**: Processing is strictly local and transient with zero user tracking, profiling, or cross-border transfer, recorded in `PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION`.
- **GDPR Art. 30 / Art. 35 Determination**:
  - **Personal Data Asset**: `DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS` (`confidential-pii`, `session-only`, `hard-delete`).
  - **Record of Processing**: `PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION` (`legitimate-interests`, `cross-border-transfer: false`, `subprocessors: []`).
  - **Special Category / High Risk**: Zero GDPR Art. 9 special categories, zero `RESTRICTED_SENSITIVE_PII`, zero profiling -> `dpia-required: false`.
- **Upstream Traceability (Canonical IDs; Cryptographic Digests Maintained Strictly in `<!-- citations: ... -->`)**:
  - `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`, `LC-085-PDAC-V5-MIGRATION-LIFECYCLE`, `FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2`, `FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT`, `FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES`, `FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC`, `SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME`, `SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY`, `DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS`, and `PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION`.

## 3. Privacy Verification Criteria in Gherkin Format

```gherkin
@PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Data Minimization and Zero Host-Path or PII Leakage Across v5.0.0 Migration, PDaC Artifact Graph, MCP sdd_deposit, and Post-Edit Guard
  As a Data Protection Officer governing AI-SDLC
  I want v5.0.0 migration backups and reports, PDaC graph/inspector/traceability/context-packer/export outputs, MCP sdd_deposit responses, and guard-post-edit.cjs diagnostics to exclude absolute host paths, OS usernames, Git author emails, and environment secrets
  So that repository outputs, CI logs, and LLM prompt contexts satisfy GDPR Art. 5(1)(c) and Art. 25 data minimization

  @privacy @gdpr @nominal
  Scenario: Migration v5.0.0 backups, migration reports, and PDaC graph/inspector/traceability/context/export outputs emit only repo-relative POSIX paths without PII
    Given a repository located under "/Users/operator/workspace" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc migrate", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", and "scripts/export-active-requirements.ts" execute
    Then the automatic "TERM-085-V5-MIGRATION-BACKUP" directory is confined inside gitignored ".backup/" within "repoRoot"
    And all migration reports, backup manifests, graph/inspector/traceability/context-pack outputs, and bilingual active-requirements exports contain only "repoRoot"-relative POSIX paths with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets

  @privacy @gdpr @boundary
  Scenario Outline: MCP sdd_deposit responses and guard-post-edit.cjs diagnostics normalize host paths across operating systems without leaking operator PII
    Given a workspace located under "<host_path_prefix>" processing "<surface>"
    When "<surface>" emits a response or reminder diagnostic
    Then every emitted file path is normalized relative to "repoRoot" using POSIX separators
    And the output contains zero occurrences of "<host_path_prefix>", Git author emails, or environment secrets

    Examples:
      | host_path_prefix       | surface                |
      | /Users/operator/repo   | sdd_deposit            |
      | C:\Users\operator\repo | guard-post-edit.cjs    |
      | /home/operator/repo    | aisdlc migrate --json  |

  @privacy @gdpr @invalid
  Scenario: Rejected MCP sdd_deposit requests, failed v5.0.0 migrations, and out-of-workspace guard payloads do not leak host paths or raw PII
    Given an invalid "sdd_deposit" payload, a "MIGRATION-FAILED" rename collision under "C:\Users\operator\repo", and an out-of-workspace "tool_input.Path" targeting "C:\Users\operator\secret.md"
    When each handler emits its fail-closed error or ignores the out-of-workspace path
    Then zero emitted error messages, JSON responses, or hook diagnostics contain "C:\Users\operator", OS usernames, Git emails, or "process.env" values
```

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization control for CHG-085 v5.0.0 migration, PDaC artifact graph/export, MCP sdd_deposit, and post-edit guard | CHG-085 |
