---
id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
type: privacy-requirement
title: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, Reports, and Evidence
status: draft
version: 0.1.0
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
    digest: sha256:fa3a9e26dd85b1234802d5a09e3501f35e338ae206b96f08b64c970bcfc8d484
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:323751c87ccc6118c4ba10b167354628661c550f813b42fcc63e5b7434879238
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:fb76665beb93fa95165ebfb6e8df6d8fd1886450942fcf46cf18ee6b079fac75
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:c7aabb6b9419008bad6dd630ae5e3fc260549596c3a815aa685d2bfb53d996bc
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
`@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp` tools executing architecture schema verification (`verify schemas`), dynamic architecture coverage auditing (`verify testing`, `verify traceability`), and `code-graph` component boundary fitness checks for `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` MUST enforce GDPR Art. 5(1)(c) / Art. 25 data minimization and `privacy-policy.yaml` (`CONFIDENTIAL_PII`: `allow_in_logs: false`, `allow_in_llm_prompts: false`) across all diagnostic, report, and evidence surfaces:
1. **Workspace-Relative POSIX Paths Only Across Diagnostics, Reports, and Evidence**:
   - Every file path emitted in CLI text/`--json` diagnostics, Markdown reports (`reports/TRACEABILITY_MATRIX.md`, testing coverage reports), MCP tool responses, and `reports/verification-evidence.json` — including discovered `architecture/`, `docs/architecture/`, and `specs/architecture/` documents, `verification[].verified-by-tests` paths, and `CMP-*` `architecture-boundaries` offending source and target import files — MUST be normalized strictly to a `repoRoot`-relative POSIX path (`/` separators).
   - Absolute host filesystem paths containing OS usernames (`/home/<user>/`, `/Users/<user>/`, `C:\Users\<user>\`), Windows drive/UNC prefixes, or resolved out-of-workspace symlink targets MUST NEVER appear in any diagnostic, report, CI log, or LLM prompt context.
2. **Bounded Safe Structural Metadata Only (Zero Raw Source Echo, Secrets, or Unbounded Scalar Leakage)**:
   - Schema validation errors, missing test-linkage diagnostics, `code-graph` boundary violation reports, and `non-executable` rationale failures MUST report only bounded safe structural metadata: canonical artifact ID (`ARCH-INTRO-*`, `CMP-*`, `ADR-*`, or `full` arc42 section ID), verification entry ID, `CMP-*` boundary rule kind, workspace-relative POSIX path, RFC 6901 JSON Pointer, and deterministic violation code/category.
   - Verifiers and reporters MUST NEVER echo arbitrary source-file or test-file contents, raw `js-yaml` `mark.snippet` excerpts, raw untrusted path/glob inputs or `assertConfinedPath` `err.message`, raw code lines, comment bodies, `process.env` tokens/secrets, Git author emails, or unbounded raw scalar strings from scanned files or `verification[].rationale` fields into CLI output, Markdown reports, `reports/verification-evidence.json`, or MCP responses.
3. **Closed-Schema Verification Evidence Integrity**:
   - Architecture verification execution results recorded in `reports/verification-evidence.json` MUST conform strictly to the closed `schemas/product/verification-evidence.schema.json` contract (`additionalProperties: false`), never persisting host paths, OS usernames, Git author emails, environment variables, or raw `rationale` text.

## 2. LINDDUN Assessment, GDPR Art. 30 / DPIA Determination, and Upstream Traceability
- **LINDDUN Threat Disposition**:
  - **Disclosure of Information (Mitigated)**: Controls 1–3 prevent OS usernames in absolute paths, incidental author emails, arbitrary source/test code snippets, unbounded `rationale` prose, and environment secrets from leaking into CLI diagnostics, `reports/TRACEABILITY_MATRIX.md`, testing coverage reports, `reports/verification-evidence.json`, CI logs, or LLM prompt contexts.
  - **Identifiability (Mitigated)**: Restricting all emitted file references to `repoRoot`-relative POSIX paths and omitting Git author metadata ensures shared reports and CI artifacts cannot be attributed to a natural person's local OS account or workstation.
  - **Linkability, Non-Repudiation, Detectability, Unawareness, Non-Compliance (Not Applicable)**: Processing is strictly local and transient with zero user tracking, profiling, or cross-border transfer.
- **GDPR Art. 30 / Art. 35 Determination (Reuse of Existing Privacy Inventory)**:
  - **No New Personal Data Asset or ROPA**: `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` introduces zero new personal data collection or storage. Incidental in-memory handling of workstation host paths and repository metadata during verification is fully covered by existing assets (`DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`) and existing GDPR Art. 30 records (`PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`, `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`).
  - **Special Category / High Risk**: Zero GDPR Art. 9 special categories, zero `RESTRICTED_SENSITIVE_PII`, zero profiling, and zero cross-border transfers -> `dpia-required: false`.
- **Upstream Traceability (Canonical IDs; Cryptographic Digests Maintained Strictly in `<!-- citations: ... -->`)**:
  - `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, `DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, `PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`, and `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`.

## 3. Privacy Verification Criteria in Gherkin Format

```gherkin
@PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Workspace-Relative Path Normalization and Data Minimization for Architecture Verification Diagnostics, Reports, and Evidence
  As a Data Protection Officer governing AI-SDLC
  I want architecture verification diagnostics, Markdown traceability and testing reports, boundary violation outputs, and reports/verification-evidence.json to emit only workspace-relative POSIX paths and bounded safe metadata
  So that OS usernames, absolute host paths, source-file contents, secrets, and raw rationale prose never leak into CLI logs, reports, CI artifacts, or LLM prompts

  @privacy @gdpr @nominal
  Scenario Outline: Architecture verification diagnostics, Markdown reports, and evidence emit workspace-relative POSIX paths only
    Given a repository located under "<host_path_prefix>" containing minimal and full arc42 artifacts with verification entries and CMP architecture-boundaries
    When "<command>" executes against the repository
    Then every emitted path in CLI output, "reports/TRACEABILITY_MATRIX.md", testing coverage reports, and "reports/verification-evidence.json" is a repoRoot-relative POSIX path
    And zero occurrences of "<host_path_prefix>", OS usernames, Git author emails, or environment secrets appear in the outputs

    Examples:
      | host_path_prefix           | command                     |
      | /home/operator/workspace   | aisdlc verify schemas       |
      | /Users/operator/workspace  | aisdlc verify testing       |
      | C:\Users\operator\repo     | aisdlc verify traceability  |

  @privacy @gdpr @boundary
  Scenario: Boundary violation and invalid-rationale diagnostics emit bounded metadata without echoing source bodies or raw secrets
    Given a "CMP-*" artifact whose source file contains an incidental email "dev@example.com" and secret literal alongside a forbidden import
    And an architecture artifact declaring an invalid "verification[].rationale" containing an incidental identifier or secret token
    When "aisdlc verify testing" and "aisdlc verify traceability" evaluate the repository
    Then diagnostics report only the offending artifact ID, verification or boundary rule metadata, and workspace-relative POSIX paths
    And no arbitrary source-file contents, incidental emails, secrets, or raw unbounded rationale strings are echoed into CLI output, Markdown reports, or evidence JSON

  @privacy @gdpr @invalid
  Scenario: Rejected out-of-workspace path or symlink escape does not leak resolved host paths in failure diagnostics
    Given an arc42 artifact referencing an out-of-workspace path or symlink resolving under "/Users/operator/private"
    When "aisdlc verify schemas", "aisdlc verify testing", or "aisdlc verify traceability" fails closed
    Then the failure diagnostic rejects the unsafe reference without exposing "/Users/operator/private" or host environment metadata
```

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-30 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization and host-path redaction control for CHG-098 architecture verification coverage | CHG-098 |
