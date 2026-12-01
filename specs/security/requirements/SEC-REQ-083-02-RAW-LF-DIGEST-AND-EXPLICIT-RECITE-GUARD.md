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
---

<!--
citations:
  - id: ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING
    digest: sha256:fa13b73bda0dc689a61f7264a658fe0981e62825e1b7bfae5ea89e7dd8955cd4
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
    digest: sha256:177a22250f85a35f5aa0e48eccd057a8a504b399c95d30fd18f3f556c74891e1
-->

# SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard

## 1. Technical Control Statement
Cryptographic citation pinning and `.feature` attestation across `@aisdlc/core` and `@aisdlc/cli` MUST prevent silent drift masking, section-stripping hash evasion, and unauthorized baseline mutation:
1. **Unstripped Full-File Raw-LF SHA-256 (`CWE-345`, `CWE-328`)**: Both `pdac-graph.ts` and `bdd-runner.ts` MUST compute `sha256:<64-lowercase-hex>` digests over the complete raw file bytes after normalizing only CRLF (`0x0D 0x0A`) and lone CR (`0x0D`) to LF (`0x0A`) in lossless 1:1 byte space (`latin1`), without stripping `Revision History` sections, BOMs, or trailing whitespace and without accepting legacy dual `digest`/`rawDigest` fallbacks.
2. **Prohibition of Silent Digest Re-Pinning in `check --fix`**: `aisdlc check --fix` MUST NEVER invoke citation digest rewriting; any byte modification to an upstream cited artifact MUST leave downstream citations stale (`PRODUCT061`) and block `aisdlc verify all` until an operator explicitly runs `aisdlc pdac recite`.
3. **Strict Digest Format & Protected-Branch Write Guard**: Citation `digest` fields MUST match `^sha256:[0-9a-f]{64}$` (rejecting uppercase hex, truncated hashes, or unknown algorithms with `PRODUCT002`/`PRODUCT060`), and mutating `aisdlc pdac recite` (without `--dry-run`) MUST abort with exit code `1` before modifying any file when `HEAD` resolves to `main`, `master`, or `release/*`.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream Citations (LF SHA-256)**:
  - `ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING`: `sha256:fa13b73bda0dc689a61f7264a658fe0981e62825e1b7bfae5ea89e7dd8955cd4`
  - `UC-083-PDAC-V03-CORE`: `sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0`
  - `FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE`: `sha256:177a22250f85a35f5aa0e48eccd057a8a504b399c95d30fd18f3f556c74891e1`
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-02-raw-lf-digest-and-explicit-recite-guard.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: cryptographic-integrity`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD @security @mitigation @automated @regression @cryptographic-recite-guard
Feature: Full-Byte RFC 0038 SHA-256 Integrity, Anti-Silent-Recite Isolation, and Protected-Branch Guard
  As a Security Officer
  I want full-file raw-LF SHA-256 digests enforced without section stripping and refreshed exclusively via branch-guarded "aisdlc pdac recite"
  So that rogue agents cannot hide specification edits inside stripped sections or silently erase drift via "aisdlc check --fix"

  @nominal
  Scenario: Explicit aisdlc pdac recite on a working branch re-pins exact raw-LF SHA-256 digests auditably
    Given a working branch "feat/CHG-083-pdac-v03-core" with a legitimate edit to an upstream specification
    When the operator executes "aisdlc pdac recite"
    Then recorded downstream citation pins update to the exact full-file raw-LF "sha256:<64-lowercase-hex>" digest
    And "aisdlc verify pdac" reports 0 stale citations across Windows CRLF and POSIX LF checkouts

  @boundary
  Scenario Outline: Tampering vectors across trailing sections, routine auto-fix, and protected branches are caught deterministically
    Given a repository state exhibiting "<tampering_vector>"
    When "<invoked_command>" executes
    Then the security control enforces "<mitigation_result>"

    Examples:
      | tampering_vector                                                          | invoked_command      | mitigation_result                                                    |
      | stealth text appended under a "## Revision History" section               | aisdlc verify pdac   | raw-LF SHA-256 changes and flags stale citation drift (PRODUCT061)   |
      | stale downstream citation pin present before routine pre-flight auto-fix  | aisdlc check --fix   | citation pin on disk remains unchanged and drift stays visible       |
      | mutating recite invoked while HEAD is on "main" or "release/v5.0.0"       | aisdlc pdac recite   | command aborts with exit code 1 and writes 0 bytes to disk           |
      | recite invoked with "--dry-run" on a protected branch                     | aisdlc pdac recite   | previews candidate digest updates read-only without mutating files   |

  @invalid
  Scenario: Forged, truncated, uppercase, or non-SHA256 digest strings are rejected by citation verification
    Given a specification whose citation digest is "md5:d41d8cd98f00b204e9800998ecf8427e" or uppercase 64-hex
    When "aisdlc verify pdac" validates citation integrity
    Then validation fails with a deterministic schema or citation error and exit status "1"
```
