---
id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
type: privacy-requirement
title: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, Reports, and Evidence
status: draft
version: 0.2.0
schema-version: '1.0'
privacy-principle: data-minimization
linddun-category: disclosure-of-information
governs-ropa:
  - PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION
  - PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION
protects-data-assets:
  - DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
  - DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
compliance-references:
  - GDPR-Art-5-1-c-Data-Minimization
  - GDPR-Art-25-Privacy-by-Design-and-Default
  - GDPR-Art-30-ROPA
  - LOPDGDD-Title-V-Privacy-by-Design
  - ISO-27701-A.7.4
acceptance-format: gherkin
cucumber-tags:
  - '@PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION'
  - '@privacy'
  - '@gdpr'
  - '@automated'
  - '@regression'
  - '@arch-verification-data-minimization'
supersedes: null
superseded-by: null
quality-attribute: privacy
applies-to:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
verification:
  - scenario-ref: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
  - scenario-ref: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---

<!--
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:776ff6724a30f6c941fd8d945f2e9fc84871d5d3dcc75a9f8d039829f33cd107
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:3dfe6c7d274812c412e7e742cafd19f1998b39e2e4e643818d50236af976ea44
  - id: DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
    digest: sha256:7afdac3501e805ed2a9d850888158eb8593dfca165b7020c5db3119138754cf1
  - id: PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION
    digest: sha256:bf65d6d5f7ca6795357a82eb811128ee9821848e971f707e2ce2b82e6123feaf
  - id: DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
    digest: sha256:a86239939d1c7768533bb4e7d920f0e6be922beb75874235dfa08a60fb1173ec
  - id: PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION
    digest: sha256:fd33d53ff870c1f20e79c83dcb2d06eaeb4a096b55efac4f64b173f37e713f46
-->

# PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, Reports, and Evidence

## 1. Technical Privacy Control Statement
`@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp` components executing Gate 8 breaking v7 architecture schema validation (`aisdlc verify schemas` across all 13 closed `minimal` + `full` arc42 schemas in `schemas/architecture/`) and dedicated Gate 15 dynamic architecture verification coverage and fresh-disk `code-graph` component boundary fitness auditing (`aisdlc verify architecture` and MCP tool `verify_architecture`, orchestrated inside `aisdlc verify all` without duplicating execution inside Gate 2 `verify traceability` or Gate 4 `verify testing`) for `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` (`SemVer 6.4.0 -> 7.0.0`, non-backward-compatible) MUST enforce GDPR Art. 5(1)(c) / Art. 25 data minimization and `privacy-policy.yaml` (`CONFIDENTIAL_PII`: `allow_in_logs: false`, `allow_in_llm_prompts: false`) across all CLI, MCP `verify_architecture`, and evidence surfaces:
1. **Workspace-Relative POSIX Paths Only Across CLI Diagnostics, MCP `verify_architecture` Responses, and Evidence**:
   - Every file path emitted in Gate 8 (`aisdlc verify schemas`), Gate 15 (`aisdlc verify architecture`), and orchestrated `aisdlc verify all` CLI text/`--json` diagnostics, MCP `verify_architecture` responses (including error and confinement-rejection payloads), and `reports/verification-evidence.json` — including discovered `architecture/`, `docs/architecture/`, and `specs/architecture/` documents across all 13 breaking v7 `minimal` + `full` arc42 schemas (where `verification[]` with `minItems: 1` is strictly required on all 13 schemas with zero legacy exemptions and `architecture-boundaries` is strictly required on all executable `CMP-*` with `implementation-type` in `service | dll | function` and optional yet enforced fail-closed on `composite`), `verification[].verified-by-tests` paths, and `CMP-*` `architecture-boundaries` offending source and target import files — MUST be normalized strictly to a `repoRoot`-relative POSIX path (`/` separators).
   - Absolute host filesystem paths containing OS usernames (`/home/<user>/`, `/Users/<user>/`, `C:\Users\<user>\`), Windows drive/UNC prefixes, raw untrusted MCP `verify_architecture` `root` inputs, or resolved out-of-workspace symlink targets MUST NEVER appear in any CLI diagnostic, MCP `verify_architecture` response, `reports/verification-evidence.json`, CI log, or LLM prompt context.
2. **Bounded Safe Structural Metadata & MCP `verify_architecture` Response Minimization (Zero Raw Source Echo, Error-Path Leaks, Secrets, or Raw `rationale` Echo)**:
   - Gate 8 breaking v7 schema validation failures (including missing/empty `verification[]` on any of the 13 `minimal` + `full` arc42 schemas, disallowed legacy `type: adr` instead of canonical `architecture-decision-record`, or missing `architecture-boundaries` on executable `CMP-*`), Gate 15 missing test-linkage / anchored-evidence diagnostics, fresh-disk `code-graph` boundary violation reports (including zero-matched `source-paths` and `MAX_INDEX_FILES` truncation failures), `non-executable` rationale failures, and MCP `verify_architecture` tool responses MUST report only bounded safe structural metadata: canonical artifact ID (`ARCH-INTRO-*`, `CMP-*`, `ADR-*`, or `full` arc42 section ID), verification entry ID / `anchor`, `CMP-*` boundary rule kind, workspace-relative POSIX path, RFC 6901 JSON Pointer, and deterministic violation code/category.
   - CLI verifiers and MCP `verify_architecture` handlers MUST NEVER echo OS usernames, absolute host paths, raw `assertConfinedPath` `err.message`, raw `js-yaml` `mark.snippet` excerpts, raw `verification[].rationale` prose, raw untrusted path/glob/MCP `root` inputs, arbitrary source-file or test-file contents, raw code lines, comment bodies, `process.env` tokens/secrets, Git author emails, or unbounded raw scalar strings from scanned files into CLI output, MCP `verify_architecture` responses, `reports/verification-evidence.json`, CI logs, or LLM prompt contexts.
3. **Closed-Schema `B6-R2` Verification Evidence Integrity (`reports/verification-evidence.json`)**:
   - Architecture verification execution results recorded in `reports/verification-evidence.json` MUST conform strictly to the closed `schemas/product/verification-evidence.schema.json` contract (`additionalProperties: false`), including `B6-R2` closed `evidenceTargetId` and `evidenceCitationRecord` (`additionalProperties: false`) supporting canonical architecture target IDs (`ARCH-INTRO-*`, `CMP-*`, `ADR-*`, etc.) and check-specific `anchor` citations with zero unmodeled properties.
   - `reports/verification-evidence.json` MUST record workspace-relative POSIX paths only and MUST NEVER persist host paths, OS usernames, Git author emails, environment variables, raw `assertConfinedPath` `err.message`, raw `js-yaml` `mark.snippet`, or raw `verification[].rationale` text.

## 2. LINDDUN Assessment, GDPR Art. 30 / DPIA Determination, and Upstream Traceability
- **LINDDUN Threat Disposition**:
  - **Disclosure of Information (Mitigated)**: Controls 1–3 prevent OS usernames in absolute host paths, incidental author emails, raw `assertConfinedPath` `err.message`, raw `js-yaml` `mark.snippet` excerpts, arbitrary source/test code snippets, raw `rationale` prose, and environment secrets from leaking into Gate 8 (`aisdlc verify schemas`) or Gate 15 (`aisdlc verify architecture` / `aisdlc verify all`) CLI diagnostics, MCP `verify_architecture` responses, `reports/verification-evidence.json`, CI logs, or LLM prompt contexts.
  - **Identifiability (Mitigated)**: Restricting all emitted file references across CLI diagnostics, MCP `verify_architecture` responses, and `reports/verification-evidence.json` to `repoRoot`-relative POSIX paths and omitting Git author metadata ensures shared reports, MCP payloads, and CI artifacts cannot be attributed to a natural person's local OS account or workstation.
  - **Linkability, Non-Repudiation, Detectability, Unawareness, Non-Compliance (Not Applicable)**: Processing is strictly local and transient with zero user tracking, profiling, or cross-border transfer.
- **GDPR Art. 30 / Art. 35 Determination (Reuse of Existing Privacy Inventory)**:
  - **No New Personal Data Asset or ROPA**: `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` introduces zero new personal data collection or storage. Incidental in-memory handling of workstation host paths and repository metadata during Gate 8 and Gate 15 verification is fully covered by existing assets (`DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`) and existing GDPR Art. 30 records (`PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`, `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`).
  - **Special Category / High Risk**: Zero GDPR Art. 9 special categories, zero `RESTRICTED_SENSITIVE_PII`, zero profiling, and zero cross-border transfers -> `dpia-required: false`.
- **Upstream Traceability (Canonical IDs; Cryptographic Digests Maintained Strictly in `<!-- citations: ... -->`)**:
  - `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, `DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, `PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`, and `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`.

## 3. Privacy Verification Criteria in Gherkin Format

```gherkin
@PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, MCP Responses, and Evidence
  As a Data Protection Officer governing AI-SDLC
  I want Gate 8 (aisdlc verify schemas), dedicated Gate 15 (aisdlc verify architecture and MCP verify_architecture, orchestrated inside aisdlc verify all), and reports/verification-evidence.json to emit only workspace-relative POSIX paths and bounded safe metadata
  So that OS usernames, absolute host paths, raw assertConfinedPath err.message, raw js-yaml mark.snippet, source-file contents, secrets, and raw rationale prose never leak into CLI logs, MCP responses, CI artifacts, or LLM prompts

  @privacy @gdpr @nominal
  Scenario Outline: Gate 8, Gate 15 CLI/MCP responses, and B6-R2 closed verification evidence emit workspace-relative POSIX paths only
    Given a repository located under "<host_path_prefix>" containing breaking v7 minimal and full arc42 artifacts across all 13 closed schemas with required verification[] entries and required executable CMP architecture-boundaries
    When "<surface>" executes against the repository
    Then every emitted path in CLI diagnostics, MCP "verify_architecture" responses, and "reports/verification-evidence.json" (conforming to closed B6-R2 "evidenceTargetId" and "evidenceCitationRecord" with "additionalProperties: false") is a repoRoot-relative POSIX path
    And zero occurrences of "<host_path_prefix>", OS usernames, Git author emails, raw "rationale" prose, or environment secrets appear in the outputs

    Examples:
      | host_path_prefix           | surface                     |
      | /home/operator/workspace   | aisdlc verify schemas       |
      | /Users/operator/workspace  | aisdlc verify architecture  |
      | C:\Users\operator\repo     | MCP verify_architecture     |
      | /home/operator/workspace   | aisdlc verify all           |

  @privacy @gdpr @boundary
  Scenario: Schema, YAML, boundary violation, and rationale diagnostics emit bounded metadata without echoing source bodies, snippets, secrets, or raw rationale
    Given an executable "CMP-*" artifact whose source file contains an incidental email "dev@example.com" and secret literal alongside a forbidden import
    And an instantiated arc42 artifact triggering a breaking v7 schema error, malformed YAML frontmatter, or invalid "verification[].rationale" containing an incidental identifier or secret token
    When Gate 8 ("aisdlc verify schemas") and dedicated Gate 15 ("aisdlc verify architecture" and MCP "verify_architecture", standalone or via "aisdlc verify all") evaluate the repository
    Then CLI diagnostics and MCP "verify_architecture" responses report only bounded structural metadata (offending artifact ID, verification entry or boundary rule kind, JSON Pointer, deterministic violation code, and workspace-relative POSIX paths)
    And zero arbitrary source-file contents, incidental emails, secrets, raw "js-yaml" "mark.snippet" excerpts, or raw "rationale" strings are echoed into CLI output, MCP "verify_architecture" responses, or "reports/verification-evidence.json"

  @privacy @gdpr @invalid
  Scenario: Rejected out-of-workspace path, symlink escape, or unconfined MCP root fails closed without leaking host paths or raw assertConfinedPath err.message
    Given an arc42 artifact referencing an out-of-workspace path or symlink resolving under "/Users/operator/private" or an MCP "verify_architecture" request targeting an unconfined host root under "/Users/operator/private"
    When Gate 8 ("aisdlc verify schemas"), dedicated Gate 15 ("aisdlc verify architecture" or MCP "verify_architecture"), or "aisdlc verify all" fails closed
    Then the failure diagnostic and MCP error response reject the unsafe reference without exposing "/Users/operator/private", OS usernames, raw "assertConfinedPath" "err.message", or host environment metadata
```

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-30 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization and host-path redaction control for CHG-098 architecture verification coverage | CHG-098 |
| **0.2.0** | 2026-12-30 | Privacy Officer (`agent-privacy-officer`) | Aligned with SemVer 7.0.0 breaking v7 arc42 schemas (13 closed schemas requiring `verification[]` and executable `CMP-*` `architecture-boundaries`), dedicated Gate 15 (`aisdlc verify architecture` + MCP `verify_architecture`, orchestrated inside `aisdlc verify all`), MCP `verify_architecture` response minimization, and `B6-R2` closed `evidenceTargetId` / `evidenceCitationRecord` (`additionalProperties: false`) | CHG-098 |
