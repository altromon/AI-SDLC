---
id: PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
type: privacy-requirement
title: Data Minimization and Zero Host-Path or PII Leakage Across v5.0.0 Migration, PDaC Artifact Graph, MCP sdd_deposit, and Post-Edit Guard
status: active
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
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
  - id: FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
    digest: sha256:7477bd4e2a91a43ab1047553c3617a22a0889a2ca732ad4962751dfebdce04d6
  - id: FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
    digest: sha256:f13356f78f861c42dae51b6a8cbe752de021a92fbb4aeb9cd1876a64f520ab87
  - id: FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
    digest: sha256:0531a5cddfd30d018bdb46e9876015e2d1a5cdf50f1f7e11b4b79f04cbc3f182
  - id: FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
    digest: sha256:787b69936f58589fd67dd8bc78adfa64d1d680733ce9d0b9c043677fe4f41618
  - id: SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
    digest: sha256:f76f82027c2e2476e3743583e9881724bbc0a93d5e72203355415770ca4bf9e8
  - id: SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
    digest: sha256:f4e663bd985b965ed1bf061c1564440fc8674839b6a273c0443e003d4436281e
  - id: DATA-ASSET-085-01-SDD-GRAPH-MIGRATE-OPERATOR-IDENTIFIERS
    digest: sha256:06a08b04c510d108d28e0537bf968a62cad730ef25e76ec0a5e93799cd952e80
  - id: PRIV-ROPA-085-01-SDD-GRAPH-MIGRATE-MINIMIZATION
    digest: sha256:1adb0e9a7e4273657c5de3bbb757a65831b26bee495edb61496db228a92603e6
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
@PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION @functional @automated @regression
Feature: PDaC v0.3 Transversal Integration Across SDD, Graph, Inspector, Traceability, MCP, v5.0.0 Migration, and Agents/Skills Sync
  As an AI-SDLC human engineer or AI agent
  I want SDD integration/scaffolding and MCP tools to handle LC, SB, TERM, and CON cleanly without injecting Gherkin into FR, the artifact graph/inspector/traceability/context-packer/exporter to traverse the complete PDaC v0.3 graph, aisdlc migrate v5.0.0 to safely backup and rename legacy workspaces, and all 10 agents, 8 skills, rules, and post-edit guard to stay synced with zero drift
  So that every AI-SDLC CLI command, MCP tool, migration path, and AI agent workflow operates consistently on PDaC v0.3

  @nominal
  Scenario: SDD promotion, complete PDaC v0.3 graph and bilingual export, safe v5.0.0 migration, and zero-drift agent sync succeed end to end
    Given a PDaC v0.3 workspace with UC, TERM, LC, SB, BR, FR, QR, CON, SEC-REQ, and PRIV-REQ artifacts and a legacy v4 migration fixture
    When "sdd integrate", "sdd_deposit", "aisdlc report dashboard", "aisdlc inspect", "aisdlc verify traceability", "aisdlc context pack", "scripts/export-active-requirements.ts", "aisdlc migrate", and "aisdlc sync" execute
    Then "sdd integrate" promotes LC, SB, and TERM to "active" without injecting fenced Gherkin blocks into FR files
    And "dashboard-graph.ts", "inspector", "traceability", "task-context-packer", and bilingual active-requirements export include TERM, LC, SB, and CON nodes and edges
    And "aisdlc migrate" creates a confined ".backup/" snapshot, executes two-step lowercase renaming, strips legacy D2 fields, and rewrites artifacts to closed v1alpha2 schemas
    And "aisdlc verify skills" and "agent-native-configs-drift.spec.ts" pass with zero drift across all 10 agents, 8 skills, IDE rules, and "scripts/guard-post-edit.cjs"

  @boundary
  Scenario Outline: Transversal PDaC v0.3 subsystems enforce exact boundary contracts
    Given a fixture workspace configured with "<boundary_case>"
    When "<surface>" executes
    Then the deterministic result matches "<expected_outcome>"

    Examples:
      | boundary_case                                                              | surface                               | expected_outcome                                                               |
      | completed CHG citing FR, LC, SB, TERM, and CON                             | sdd integrate                         | promotes all cited PDaC v0.3 artifacts to active with zero Gherkin in FR       |
      | Spanish PDaC v0.3 FR with "## Requisito" and derived-from                  | scripts/export-active-requirements.ts | exports normative text with repoRoot-relative POSIX path and zero file:/// URI |
      | legacy v4 FR with uppercase filename and legacy D2 fields                  | aisdlc migrate                        | writes .backup/, performs two-step lowercase rename, emits closed v1alpha2     |
      | edit to specs/product/sb-085-nominal-sdd-graph-migrate-sync.md             | scripts/guard-post-edit.cjs           | emits reminder for gherkin extract, pdac recite, and check --fix               |

  @invalid
  Scenario: Migration backup failure or case-folding rename collision aborts fail-closed preserving backup integrity
    Given a legacy v4 workspace where backup creation fails or two distinct files fold to the same lowercase filename
    When "aisdlc migrate" executes
    Then migration transitions "LC-085-PDAC-V5-MIGRATION-LIFECYCLE" to "MIGRATION-FAILED" with a non-zero exit code
    And backup failure leaves zero files mutated while rename collision preserves the backup snapshot intact

  @security @mitigation
  Scenario: Symlink escapes in migrate v5, crafted SDD/MCP IDs, XSS payloads in dashboard graph, and out-of-workspace guard paths fail closed
    Given a symlinked target in "specs/", an MCP "sdd_deposit" payload with "../" or newline YAML injection, a TERM title containing "</script><img src=x onerror=alert(1)>", and a guard payload targeting "../outside.md"
    When each subsystem validates and processes the untrusted input
    Then symlink escapes and crafted IDs are rejected fail-closed, dashboard HTML/JSON escapes raw "<" and "</script>", and "guard-post-edit.cjs" ignores out-of-workspace paths without reading them

  @privacy @gdpr
  Scenario: Migration reports, PDaC graph/inspector/context/export outputs, MCP sdd_deposit responses, and guard diagnostics exclude host paths and PII
    Given a workspace located under "/Users/operator/repo" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc migrate --json", "aisdlc report dashboard", "aisdlc inspect", "aisdlc context pack", "scripts/export-active-requirements.ts", "sdd_deposit", and "scripts/guard-post-edit.cjs" run
    Then every emitted file path is normalized to a "repoRoot"-relative POSIX string with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets
```

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization control for CHG-085 v5.0.0 migration, PDaC artifact graph/export, MCP sdd_deposit, and post-edit guard | CHG-085 |


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de especificación | chg-085-sdd-graph-mcp-migrate-agents |
