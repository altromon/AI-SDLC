---
id: PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION
type: privacy-requirement
title: Workspace-Relative Path Normalization and Zero Raw Test Source Echo for Gate 16 Test Quality Diagnostics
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
  - '@PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION'
  - '@privacy'
  - '@gdpr'
  - '@automated'
  - '@regression'
  - '@test-quality-data-minimization'
supersedes: null
superseded-by: null
quality-attribute: privacy
applies-to:
  - UC-099-AST-ANTI-VACUOUS-TEST-GATE
  - LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
verification:
  - scenario-ref: SB-099-NOMINAL-POLYGLOT-TEST-QUALITY-VERIFICATION
  - scenario-ref: SB-099-FAIL-VACUOUS-AND-TAUTOLOGICAL-TESTS
uses-terms:
  - TERM-099-AST-ANTI-VACUOUS-TEST-GATE
---

<!--
citations:
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:e0e02916ae0e48ec82d1393debc3d82e20e7f7f73469d495c7387e901612ae2b
  - id: LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
    digest: sha256:dddf82e4d7325669795215f23b8c1cb8016647dbf575021ad732bfbffc31e792
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:57b79047e32c1cb0df733ed022ed5290fbe94db96fea5a658f00039a56a059f2
  - id: SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
    digest: sha256:a1cea10631d2e964dda3d3eff7bdce948d19d010f723c8fc0c92cb476e054941
  - id: DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS
    digest: sha256:7afdac3501e805ed2a9d850888158eb8593dfca165b7020c5db3119138754cf1
  - id: PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION
    digest: sha256:bf65d6d5f7ca6795357a82eb811128ee9821848e971f707e2ce2b82e6123feaf
  - id: DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
    digest: sha256:a86239939d1c7768533bb4e7d920f0e6be922beb75874235dfa08a60fb1173ec
  - id: PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION
    digest: sha256:fd33d53ff870c1f20e79c83dcb2d06eaeb4a096b55efac4f64b173f37e713f46
-->

# PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION: Workspace-Relative Path Normalization and Zero Raw Test Source Echo for Gate 16 Test Quality Diagnostics

## 1. Technical Privacy Control Statement
`@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp` components executing dedicated Quality Gate 16 (`aisdlc verify test-quality`, `pnpm run verify:test-quality`, and MCP tool `verify_test_quality`, standalone or orchestrated inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })`) for `UC-099-AST-ANTI-VACUOUS-TEST-GATE` (`SemVer 7.0.0 -> 7.1.0`, `profile: minor`) MUST enforce GDPR Art. 5(1)(c) / Art. 25 data minimization and `privacy-policy.yaml` (`CONFIDENTIAL_PII`: `allow_in_logs: false`, `allow_in_llm_prompts: false`) across all CLI, MCP, and audit surfaces:
1. **Workspace-Relative POSIX Paths Only Across CLI, MCP, and `mcp-audit.jsonl`**:
   - Every file path emitted in Gate 16 CLI text and `--json` outputs, MCP `verify_test_quality` responses (including error and confinement-rejection payloads), composite runner outputs (`aisdlc verify all`, `aisdlc check`, MCP `verify({ profile: "full" })`), and `mcp-audit.jsonl` audit records MUST be normalized strictly to a `repoRoot`-relative POSIX path (`/` separators).
   - Absolute host filesystem paths, OS usernames (`/Users/<user>`, `/home/<user>`, `C:\Users\<user>`), Windows drive/UNC prefixes, raw caller MCP `root` inputs, resolved out-of-workspace symlink targets, and raw `assertConfinedPath` or `resolveStrictConfinedRoot` error messages (`err.message`) MUST NEVER appear in any CLI output, MCP `verify_test_quality` response, `mcp-audit.jsonl` entry, CI log, or LLM prompt context.
2. **Zero Raw Test Source Echo (Bounded Safe Structural Metadata Only)**:
   - Gate 16 violation diagnostics across all 6 supported language ecosystems (TypeScript/JavaScript via `ts-morph` AST plus Python, Go, Rust, C#, and Java via structural scanners) and all 5 defect classes (`TAUTOLOGICAL_ASSERTION`, `ASSERTIONLESS_TEST`, `SWALLOWED_EXCEPTION`, `TRIVIAL_EMPTY_TEST`, `NO_SUT_COUPLING_TEST`) MUST emit bounded safe structural metadata ONLY:
     - `file` (workspace-relative POSIX path),
     - `line` (1-indexed integer line number),
     - `testName` (bounded and sanitized test case identifier),
     - `code` (canonical defect class enum), and
     - a fixed, deterministic message/remediation string.
   - Gate 16 MUST NEVER echo raw test body lines, assertion expressions containing embedded credentials or PII test fixtures, source excerpts, comment bodies, `process.env` tokens/secrets, or Git author emails into CLI text/`--json` output, MCP `verify_test_quality` responses, `mcp-audit.jsonl`, CI logs, or LLM prompt contexts.

## 2. LINDDUN Assessment, GDPR Art. 30 / DPIA Determination, and Upstream Traceability
- **LINDDUN Threat Disposition**:
  - **Disclosure of Information (Mitigated)**: Controls 1–2 prevent OS usernames in absolute host paths, raw caller MCP `root` inputs, raw `assertConfinedPath`/`resolveStrictConfinedRoot` error messages, and raw test source lines containing embedded credentials or PII fixtures from leaking into CLI diagnostics, MCP `verify_test_quality` responses, `mcp-audit.jsonl`, CI logs, or LLM prompts.
  - **Identifiability (Mitigated)**: Restricting all emitted file references to `repoRoot`-relative POSIX paths and omitting Git author metadata ensures shared reports, MCP payloads, and `mcp-audit.jsonl` records cannot be attributed to a natural person's local OS account or workstation.
  - **Linkability, Non-Repudiation, Detectability, Unawareness, Non-Compliance (Not Applicable)**: Static analysis is strictly local and transient with zero user tracking, profiling, or cross-border transfer.
- **GDPR Art. 30 / Art. 35 Determination (Reuse of Existing Privacy Inventory)**:
  - **No New Personal Data Asset or ROPA**: `UC-099-AST-ANTI-VACUOUS-TEST-GATE` introduces zero new personal data processing, collection, or storage. Incidental in-memory handling of workstation host paths and repository metadata during Gate 16 execution is fully covered by existing assets (`DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`) and existing GDPR Art. 30 records (`PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`, `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`).
  - **Special Category / High Risk**: Zero GDPR Art. 9 special categories, zero `RESTRICTED_SENSITIVE_PII`, zero profiling, and zero cross-border transfers -> `dpia-required: false`.
- **Upstream Traceability (Canonical IDs; Cryptographic Digests Maintained Strictly in `<!-- citations: ... -->`)**:
  - `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, `LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE`, `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001`, `SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE`, `DATA-ASSET-083-01-PDAC-OPERATOR-IDENTIFIERS`, `PRIV-ROPA-083-01-PDAC-OPERATOR-IDENTIFIER-MINIMIZATION`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`, and `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`.

## 3. Privacy Verification Criteria in Gherkin Format

```gherkin
@PRIV-REQ-099-01-TEST-QUALITY-DIAGNOSTIC-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Workspace-Relative Path Normalization and Zero Raw Test Source Echo for Gate 16 Test Quality Diagnostics
  As a Data Protection Officer governing AI-SDLC
  I want dedicated Gate 16 (aisdlc verify test-quality, MCP verify_test_quality, and mcp-audit.jsonl) to emit only workspace-relative POSIX paths and bounded safe structural metadata
  So that OS usernames, absolute host paths, raw caller MCP root inputs, raw confinement error messages, and raw test source lines containing credentials or PII fixtures never leak into CLI logs, MCP responses, audit logs, CI artifacts, or LLM prompts

  @privacy @gdpr @nominal
  Scenario Outline: Gate 16 CLI outputs, MCP verify_test_quality responses, and mcp-audit.jsonl emit workspace-relative POSIX paths only
    Given a repository located under "<host_path_prefix>" containing polyglot test suites analyzed by Gate 16
    When "<surface>" executes against the repository
    Then every emitted file path in CLI text or "--json" output, MCP "verify_test_quality" responses, and "mcp-audit.jsonl" is a repoRoot-relative POSIX path
    And zero occurrences of "<host_path_prefix>", OS usernames, Windows drive prefixes, or Git author emails appear in any output or audit record

    Examples:
      | host_path_prefix           | surface                            |
      | /home/operator/workspace   | aisdlc verify test-quality         |
      | /Users/operator/workspace  | aisdlc verify test-quality --json  |
      | C:\Users\operator\repo     | MCP verify_test_quality            |
      | /home/operator/workspace   | aisdlc verify all                  |

  @privacy @gdpr @boundary
  Scenario: Violation diagnostics emit bounded structural metadata without echoing raw test source lines, credentials, or PII fixtures
    Given a test case triggering a Gate 16 violation whose body contains an embedded credential literal and an incidental synthetic email "fixture@example.com" inside an assertion expression
    When Gate 16 ("aisdlc verify test-quality", "aisdlc verify test-quality --json", or MCP "verify_test_quality") evaluates the repository
    Then the violation diagnostic emits only bounded safe structural metadata ("file", "line", bounded and sanitized "testName", "code", and a fixed message)
    And zero raw test body lines, raw assertion expressions, embedded credentials, incidental emails, or source excerpts appear in CLI output, MCP responses, or "mcp-audit.jsonl"

  @privacy @gdpr @invalid
  Scenario: Rejected unconfined MCP root or path escape fails closed without leaking raw root inputs or confinement error messages
    Given an MCP "verify_test_quality" request supplying an unconfined caller root "/Users/operator/private" or a test path escaping canonical "repoRoot"
    When Gate 16 fails closed via "resolveStrictConfinedRoot" or "assertConfinedPath"
    Then the error response and "mcp-audit.jsonl" record reject the unsafe input without exposing "/Users/operator/private", OS usernames, raw caller MCP "root" inputs, or raw "assertConfinedPath"/"resolveStrictConfinedRoot" error messages
```

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-30 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization, workspace-relative POSIX path normalization, and zero raw test source echo control for CHG-099 Gate 16 test quality verification | CHG-099 |
