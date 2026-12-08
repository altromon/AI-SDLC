---
id: DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
type: data-asset
title: Operator Identifiers and Environment Metadata Incidentally Handled by SB/LC Gherkin Compiler and BDD Verification Evidence
status: draft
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
  - name: git_commit_revision_sha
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
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
-->

# DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS: Operator Identifiers and Environment Metadata Incidentally Handled by SB/LC Gherkin Compiler and BDD Verification Evidence

## 1. Data Asset Inventory & Purpose
`UC-084-GHERKIN-SB-LC-COMPILER` does not intentionally collect personal data. During local or CI execution of `aisdlc gherkin extract`, `aisdlc verify gherkin`, `pnpm run test:bdd` (`bdd-runner.ts`), and `aisdlc verify testing`, the process transiently encounters identifiers and sensitive runtime metadata belonging to the natural persons operating the workstation or CI environment:
- **OS username embedded in absolute host paths** (e.g., `/Users/<name>/...`, `/home/<name>/...`, `C:\Users\<name>\...`) resolved from `repoRoot`, `process.cwd()`, or stack traces.
- **Git author/committer email addresses** present in local Git repository configuration or commit metadata when `bdd-runner.ts` resolves the current commit revision SHA.
- **Environment variables, CI tokens, and credentials** present in `process.env` during BDD runner execution.

No personal data is persisted. All incidental identifiers remain strictly in transient process memory and are excluded from compiled `.feature` files, polyglot step scaffolds, `reports/verification-evidence.json`, diagnostic messages (`AISDLC005`, `AISDLC006`, `PRODUCT080`–`PRODUCT081`), CI logs, and LLM prompt contexts under `PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION`.

## 2. Field-Level Sensitivity & Masking Policy

| Field Name | Sensitivity | Masking / Pseudonymization Strategy | Allowed in Logs | Allowed in AI Prompts |
| :--- | :--- | :--- | :---: | :---: |
| `os_username_in_host_path` | `pii` | `redact` (normalize to `repoRoot`-relative POSIX path) | ❌ No | ❌ No |
| `git_author_email` | `pii` | `redact` (read commit SHA only; never emit author email) | ❌ No | ❌ No |
| `process_env_secrets_and_tokens` | `pii` | `redact` (never serialize `process.env` or tokens) | ❌ No | ❌ No |
| `repo_relative_artifact_path` | `internal` | `none` | ✅ Yes | ✅ Yes |
| `git_commit_revision_sha` | `internal` | `none` | ✅ Yes | ✅ Yes |

## 3. Storage Limitation & Right to Erasure (GDPR Art. 17)
- **Maximum Retention TTL**: `session-only` — incidental identifiers exist only in transient process memory for the duration of a single CLI/BDD invocation; no output artifact persists them.
- **Erasure Mechanism**: `hard-delete` (process termination releases all in-memory buffers; `reports/verification-evidence.json` stores zero PII).
- **Special Categories (GDPR Art. 9)**: None. Zero `RESTRICTED_SENSITIVE_PII`, zero profiling, and zero cross-border transfers.

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial inventory of incidental operator identifiers and environment metadata for CHG-084 | CHG-084 |
