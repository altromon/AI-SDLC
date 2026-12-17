---
id: PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION
type: privacy-ropa
title: Record of Processing for Incidental Operator Identifiers in SB/LC Gherkin Compilation, Step Verification, and BDD Verification Evidence
status: active
version: 0.1.0
schema-version: '1.0'
lawful-basis: legitimate-interests
special-category-condition: null
processing-purpose: Transient in-memory handling of local filesystem paths, Git metadata, and process environment context while compiling SB/LC Gherkin features, verifying polyglot steps (AISDLC005), and emitting or validating reports/verification-evidence.json (AISDLC006, PRODUCT080-081), minimized so zero operator PII or secrets reach compiled .feature files, evidence JSON, diagnostics, CI logs, or LLM prompts.
use-cases:
  - UC-084-GHERKIN-SB-LC-COMPILER
data-assets:
  - DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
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
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:1bef183a274d522ab3833b9a721480cda1eeeebf2560841c00df73997c477b21
  - id: DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS
    digest: sha256:a86239939d1c7768533bb4e7d920f0e6be922beb75874235dfa08a60fb1173ec
-->

# PRIV-ROPA-084-01-BDD-COMPILER-EVIDENCE-MINIMIZATION: Record of Processing Activity (GDPR Art. 30)

## 1. Processing Activity Summary & Lawful Basis
- **Lawful Basis (GDPR Art. 6.1(f))**: `legitimate-interests` — engineers and CI runners operate the local AI-SDLC CLI and BDD runner against their own repository checkouts; transient in-memory resolution of workspace paths and Git HEAD revision SHAs is strictly necessary for deterministic compilation and cryptographic evidence verification.
- **Purpose of Processing**: Compile `SB-*`/`LC-*` Gherkin features, audit polyglot step bindings (`AISDLC005`), and emit/validate `reports/verification-evidence.json` (`AISDLC006`, `PRODUCT080`–`PRODUCT081`) without persisting or leaking operator usernames, Git author emails, environment variables, or secrets into any output sink.

## 2. Linked Product & Data Artifacts

| Dimension | Artifact ID | Relationship |
| :--- | :--- | :--- |
| **Triggering Use Cases** | `UC-084-GHERKIN-SB-LC-COMPILER` | Incidental processing during Gherkin compilation, step verification, and BDD evidence emission |
| **Data Assets Processed** | `DATA-ASSET-084-01-BDD-COMPILER-EVIDENCE-OPERATOR-IDENTIFIERS` | Host-path OS usernames, Git author emails, process environment secrets |
| **Data Subjects** | `ACT-HUMAN-ENGINEER`, `ACT-TECH-LEAD` | Natural persons operating or maintaining the repository |
| **Governing Privacy Control** | `PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION` (via `governs-ropa`) | Strict data minimization across evidence JSON, `.feature` headers, diagnostics, and BDD outputs |

## 3. International Transfers, Subprocessors & DPIA
- **Cross-Border Transfer Outside EEA**: `false` (local CLI and repository CI execution only; no external transmission of personal data).
- **Authorized Subprocessors**: None (`[]`).
- **DPIA (GDPR Art. 35)**: `dpia-required: false` — no GDPR Art. 9 special categories, no `RESTRICTED_SENSITIVE_PII`, no profiling, and no large-scale monitoring.

---

## 4. Revision History and Version Control

| Version | Date | Author / Agent | Change Description | Change Reference (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | Privacy Officer (`agent-privacy-officer`) | Initial GDPR Art. 30 ROPA entry for CHG-084 SB/LC Gherkin compiler and verification evidence | CHG-084 |


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **0.1.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de especificación | chg-084-gherkin-sb-lc-compiler |
