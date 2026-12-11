---
id: PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
type: privacy-requirement
title: Data Minimization for Verification Evidence JSON, Gherkin Compiler Outputs, Diagnostics, and BDD Execution Logs
status: active
version: 0.1.0
schema-version: '1.0'
privacy-principle: data-minimization
linddun-category: disclosure-of-information
governs-ropa:
  - PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION
protects-data-assets:
  - DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
compliance-references:
  - GDPR-Art-5-1-c-Data-Minimization
  - GDPR-Art-25-Privacy-by-Design-and-Default
  - GDPR-Art-30-ROPA
  - LOPDGDD-Title-V-Privacy-by-Design
  - ISO-27701-A.7.4
acceptance-format: gherkin
cucumber-tags:
  - '@PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION'
  - '@privacy'
  - '@gdpr'
  - '@automated'
  - '@regression'
  - '@gherkin-evidence-pii-minimization'
supersedes: null
superseded-by: null
quality-attribute: privacy
applies-to:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
verification:
  - scenario-ref: SB-084-COMPILE-AND-VERIFY-EVIDENCE
  - scenario-ref: SB-084-EMIT-VERIFICATION-EVIDENCE
  - scenario-ref: SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005
  - scenario-ref: SB-084-FAIL-3-STALE-OR-MISSING-EVIDENCE-AISDLC006
uses-terms:
  - TERM-084-VERIFICATION-EVIDENCE
  - TERM-084-SNEAK-PATH
---

<!--
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:1bef183a274d522ab3833b9a721480cda1eeeebf2560841c00df73997c477b21
  - id: FR-084-01-SB-LC-GHERKIN-COMPILER
    digest: sha256:d8fc9b011c758dc2debb065742a2abf7d66e787403df190b661f53a68485002b
  - id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
    digest: sha256:5ed5adf9bb1f6645d053fe2e74c1adaa64f54966df72592511479e258e709dab
  - id: FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
    digest: sha256:3528a76f704c58f799c769e2f5112d5666140e07890267e9e01ec7612673564d
  - id: FR-084-04-ROOT-BDD-CI-WIRING
    digest: sha256:1c212127d14072a1824d783e61cc3e5959e78a5c835c258e8319caa1e8044ca2
  - id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
    digest: sha256:6494fa68a3f0f3f96da53ff7f5ccf2eadc494c6bf51b40468eff2b2b35992fc7
  - id: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
    digest: sha256:300654b46e75075dfe62a4967262f96b4cf6731506203a0c3ee72b73df62f6fe
  - id: SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
    digest: sha256:7b5a2cd9b865cc7345a2fcda253dc9f26560322c3ad875ca77881860fe64ed4f
  - id: SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
    digest: sha256:839a6ad83e9cdb58a5001f1163d4d0860bc28594f13e8f3188be5fff7d6f1563
  - id: DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
    digest: sha256:a86239939d1c7768533bb4e7d920f0e6be922beb75874235dfa08a60fb1173ec
  - id: PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION
    digest: sha256:fd33d53ff870c1f20e79c83dcb2d06eaeb4a096b55efac4f64b173f37e713f46
-->

# PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION: Data Minimization for Verification Evidence JSON, Gherkin Compiler Outputs, Diagnostics, and BDD Execution Logs

## 1. Technical Privacy Control Statement
`@aisdlc/core` (`gherkin.ts`, `gherkin-scaffold.ts`, `gherkin-auto-scaffold.ts`, `bdd-runner.ts`, `verify testing`, `verify gherkin`), `@aisdlc/cli`, and CI BDD workflows MUST enforce GDPR Art. 5(1)(c) / Art. 25 and `privacy-policy.yaml` (`CONFIDENTIAL_PII`: `allow_in_logs: false`, `allow_in_llm_prompts: false`) for `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS` across every surface introduced by `UC-084-GHERKIN-SB-LC-COMPILER`:
1. **Strict Data Minimization in `reports/verification-evidence.json` (`bdd-runner.ts`, `PRODUCT080`–`PRODUCT081`)**:
   - `reports/verification-evidence.json` MUST contain ONLY the closed-schema fields declared in `schemas/product/verification-evidence.schema.json` (`format`, `provider`, `run-id`, `revision`, `results[].{test-id, level, outcome, citations[].{id, digest}}`).
   - Absolute local filesystem paths containing OS usernames (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`), Git author/committer names or emails, machine hostnames, environment variables (`process.env`), tokens/secrets, or any raw PII MUST NEVER be written into `reports/verification-evidence.json` (including inside `provider`, `run-id`, or `test-id`).
2. **Host-Path Redaction and PII-Free Diagnostics (`AISDLC005`, `AISDLC006`, `PRODUCT080`–`PRODUCT081`)**:
   - All text and `--json` diagnostic messages emitted by `aisdlc gherkin extract`, `aisdlc verify gherkin` (`AISDLC005`), and `aisdlc verify testing` (`AISDLC006`, `PRODUCT080`–`PRODUCT081`) MUST normalize every file path to a `repoRoot`-relative POSIX path.
   - Diagnostics MUST NOT expose absolute host prefixes (`/Users/<name>/`, `/home/<name>/`, `C:\Users\<name>\`), Git author emails, environment variables/secrets, or raw scalar PII values from malformed JSON/YAML inputs (report RFC 6901 JSON Pointers and structural expectations only).
3. **Zero PII or Host Metadata in Compiled `.feature` Headers, Comments, and Polyglot Scaffolds**:
   - Compiled `.feature` files and scaffolded polyglot step definitions (`typescript`, `python`, `go`, `rust`, `csharp`) MUST emit only deterministic `# language: en|es` headers, canonical artifact tags, and structured `SB-*`/`LC-*` clauses—never operator usernames, absolute host paths, Git author emails, hostnames, or environment variables in headers, comments, or docstrings.
4. **Sanitized BDD Runner & CI Execution Outputs (`bdd-runner.ts`, `pnpm run test:bdd`, `.github/workflows/ci.yml`)**:
   - BDD execution stdout/stderr summaries and CI job logs MUST NOT dump `process.env`, tokens, secrets, Git author emails, or local home-directory paths.

## 2. LINDDUN Assessment, GDPR Art. 30 / DPIA Determination & Upstream Traceability
- **LINDDUN Threat Disposition**:
  - **Disclosure of Information (Mitigated)**: Controls 1–4 prevent OS usernames, Git author emails, and environment secrets from leaking into `reports/verification-evidence.json`, compiled `.feature` files, diagnostic payloads, CI logs, or LLM prompt contexts.
  - **Identifiability (Mitigated)**: Normalizing all paths to `repoRoot`-relative POSIX strings and excluding Git author metadata ensures shared CI artifacts and evidence reports cannot be attributed to a workstation user's local account or personal email.
  - **Linkability, Non-Repudiation, Detectability, Unawareness, Non-Compliance (Not Applicable)**: Processing is transient and local, with zero user tracking, profiling, or cross-border transfer, documented in `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`.
- **GDPR Art. 30 / Art. 35 Determination**:
  - **Personal Data Asset**: `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS` (`confidential-pii`, `session-only`, `hard-delete`).
  - **Record of Processing**: `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION` (`legitimate-interests`, `cross-border-transfer: false`, `subprocessors: []`).
  - **Special Category / High Risk**: Zero GDPR Art. 9 special categories, zero `RESTRICTED_SENSITIVE_PII`, zero profiling -> `dpia-required: false`.
- **Upstream Traceability (Canonical IDs; Cryptographic Digests Maintained Strictly in `<!-- citations: ... -->`)**:
  - `UC-084-GHERKIN-SB-LC-COMPILER`, `FR-084-01-SB-LC-GHERKIN-COMPILER`, `FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION`, `FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE`, `FR-084-04-ROOT-BDD-CI-WIRING`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, `SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING`, `SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD`, `SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY`, `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS`, and `PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION`.

## 3. Privacy Verification Criteria in Gherkin Format

```gherkin
@PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION @privacy @gdpr @automated @regression
Feature: Data Minimization for Verification Evidence JSON, Gherkin Compiler Outputs, Diagnostics, and BDD Execution Logs
  As a Data Protection Officer governing AI-SDLC
  I want compiled .feature files, AISDLC005/AISDLC006/PRODUCT080-081 diagnostics, BDD execution outputs, and reports/verification-evidence.json to exclude OS usernames, Git author emails, and environment secrets
  So that repository specifications, CI logs, and evidence artifacts satisfy GDPR Art. 5(1)(c) and Art. 25 data minimization

  @privacy @gdpr @nominal
  Scenario: Verification evidence JSON and compiled feature files exclude OS home paths, Git emails, and environment secrets
    Given a repository located under "/Users/operator/workspace" with Git author email "dev@example.com" and secret environment variables set
    When "aisdlc gherkin extract" and "pnpm run test:bdd" execute to compile ".feature" files and emit "reports/verification-evidence.json"
    Then compiled ".feature" headers and comments contain only deterministic "# language: en|es" directives, tags, and structured SB/LC clauses
    And "reports/verification-evidence.json" contains only closed-schema fields with zero occurrences of "/Users/operator", "dev@example.com", or environment secrets

  @privacy @gdpr @boundary
  Scenario Outline: Compiler and verifier diagnostics normalize paths to repo-relative POSIX format without echoing PII
    Given a workspace under "<host_path_prefix>" triggering diagnostic "<diagnostic_code>"
    When "<command>" executes with JSON and text output
    Then every emitted file path is normalized relative to "repoRoot" using POSIX separators
    And the diagnostic output contains zero occurrences of "<host_path_prefix>", Git author emails, or environment secrets

    Examples:
      | host_path_prefix          | diagnostic_code | command               |
      | /Users/operator/repo      | AISDLC005       | aisdlc verify gherkin |
      | C:\Users\operator\repo    | AISDLC006       | aisdlc verify testing |
      | /home/operator/repo       | PRODUCT080      | aisdlc verify testing |

  @privacy @gdpr @invalid
  Scenario: Undeclared operator or PII fields injected into reports/verification-evidence.json are rejected fail-closed
    Given "reports/verification-evidence.json" contains an undeclared field such as "operator-email" or "host-path"
    When "aisdlc verify testing" validates the evidence file against "verification-evidence.schema.json"
    Then diagnostic "PRODUCT080" rejects the undeclared field using its RFC 6901 JSON Pointer without echoing raw PII values
    And the command exits with status "1"
```

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial data-minimization control for CHG-084 Gherkin compiler, diagnostics, BDD outputs, and verification evidence | CHG-084 |
