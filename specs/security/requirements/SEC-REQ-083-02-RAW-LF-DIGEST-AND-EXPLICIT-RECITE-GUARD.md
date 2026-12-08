---
id: SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
type: security-requirement
title: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: cryptography
mitigates-abuse-case:
  - ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING
compliance-references:
  - OWASP-ASVS-V6.2
  - OWASP-ASVS-V7.2
  - OWASP-ASVS-V10.3
  - CWE-345-Insufficient-Verification-of-Data-Authenticity
  - CWE-328-Use-of-Weak-Hash
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@cryptographic-recite-guard'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-001
verification:
  - scenario-ref: SB-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
---

<!--
citations:
  - id: ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING
    digest: sha256:9e5e8200da912c6a36a741c438b8ff4ea284550f04cbe0d8cbf967ef9eef9020
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:64a99598f8919a0842d59e9ef43d0d9bc00282eb3c2efb7bc8de377891c7fc24
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:6abc2e521e44e2c9f78ff21797dff2d983be0bfa86d0de9bd89098a7598fb9e5
-->

# SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard

## 1. Technical Control Statement
Cryptographic citation pinning and `.feature` attestation across `@aisdlc/core`, `@aisdlc/cli`, and `@aisdlc/mcp` MUST prevent silent drift masking, section-stripping hash evasion, and unauthorized baseline mutation:
1. **Unstripped Full-File Raw-LF SHA-256 (`CWE-345`, `CWE-328`)**: Both `pdac-graph.ts` and `bdd-runner.ts` MUST compute `sha256:<64-lowercase-hex>` digests over complete raw file bytes after normalizing only CRLF (`0x0D 0x0A`) and lone CR (`0x0D`) to LF (`0x0A`) in lossless 1:1 byte space (`latin1`), without stripping `Revision History` sections, BOMs, or trailing whitespace and without accepting legacy dual `digest`/`rawDigest` fallbacks.
2. **CLI + MCP Parity Against Silent Digest Refresh**: BOTH `@aisdlc/cli` (`aisdlc check --fix`) AND `@aisdlc/mcp` (`sdd_check_fix`, plus `verify_pdac` without unguarded `autoSync`) MUST prohibit silent citation digest rewriting; any byte edit to an upstream cited artifact MUST leave downstream citations stale (`PRODUCT061`) and block `aisdlc verify all` until an operator explicitly invokes the recite workflow (`aisdlc pdac recite`).
3. **Strict Digest Format & Fail-Closed Branch/Detached-HEAD Guard**: Citation `digest` fields MUST match `^sha256:[0-9a-f]{64}$` (`PRODUCT002`/`PRODUCT060`), and mutating `aisdlc pdac recite` (unless `--dry-run`) MUST resolve the active symbolic Git ref directly and fail closed with exit code `1` before modifying any file when `HEAD` is on `main`, `master`, `release/*`, **or in a detached or unknown `HEAD` state**, with **zero CLI or programmatic `branchOverride` backdoor**.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING`, `UC-083-PDAC-V03-CORE`, `FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE`.
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-02-raw-lf-digest-and-explicit-recite-guard.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: cryptographic-integrity`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD @security @mitigation @automated @regression @cryptographic-recite-guard
Feature: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard
  As a Security Officer
  I want full-file raw-LF SHA-256 digests enforced with CLI/MCP anti-silent-recite parity and fail-closed protected/detached-HEAD guards
  So that rogue agents cannot mask specification drift via "check --fix", "sdd_check_fix", or unguarded "verify_pdac" or mutate pins on detached/protected HEAD

  @nominal
  Scenario: Explicit aisdlc pdac recite on a named working branch re-pins exact raw-LF SHA-256 digests auditably
    Given a named working branch "feat/CHG-083-pdac-v03-core" with a legitimate edit to an upstream specification
    When the operator executes "aisdlc pdac recite"
    Then recorded downstream citation pins update to the exact full-file raw-LF "sha256:<64-lowercase-hex>" digest
    And "aisdlc verify pdac" reports 0 stale citations across Windows CRLF and POSIX LF checkouts

  @boundary
  Scenario Outline: Tampering vectors across trailing sections, CLI/MCP auto-fix, protected branches, and detached HEAD fail closed
    Given a repository state exhibiting "<tampering_vector>"
    When "<invoked_surface>" executes
    Then the security control enforces "<mitigation_result>"

    Examples:
      | tampering_vector                                                          | invoked_surface      | mitigation_result                                                    |
      | stealth text appended under a "## Revision History" section               | aisdlc verify pdac   | raw-LF SHA-256 changes and flags stale citation drift (PRODUCT061)   |
      | stale downstream citation pin present before CLI or MCP pre-flight fix    | sdd_check_fix / check --fix | citation pin on disk remains unchanged and drift stays visible |
      | MCP verify_pdac invoked while stale citation pins exist on disk           | verify_pdac          | unguarded silent digest autoSync is prohibited and drift is reported |
      | mutating recite invoked on "main", "release/v5.0.0", or detached HEAD     | aisdlc pdac recite   | fails closed with exit code 1, zero branchOverride, and 0 disk writes|
      | recite invoked with "--dry-run" on a protected or detached HEAD           | aisdlc pdac recite   | previews candidate digest updates read-only without mutating files   |

  @invalid
  Scenario: Forged, truncated, uppercase, or non-SHA256 digest strings are rejected by citation verification
    Given a specification whose citation digest is "md5:d41d8cd98f00b204e9800998ecf8427e" or uppercase 64-hex
    When "aisdlc verify pdac" validates citation integrity
    Then validation fails with a deterministic schema or citation error and exit status "1"
```
