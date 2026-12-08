---
id: FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
type: functional-requirement
title: RFC 0038 Raw LF Byte SHA-256 Digest Unification and Explicit Recite Command
status: active
derived-from:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-083-PDAC-VALIDATION
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
-->
## Requirement

# FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE: RFC 0038 Raw LF Byte SHA-256 Digest Unification and Explicit Recite Command

## 1. Normative Specification
1. **RFC 0038 Raw LF Byte SHA-256 Helper**:
   - `@aisdlc/core` MUST implement a single canonical digest helper (`contentDigestBytes(data: Buffer): string` and `contentDigest(content: string): string`) that normalizes CRLF (`0x0D 0x0A`) and lone CR (`0x0D`) byte sequences to LF (`0x0A`) over raw bytes (using 1:1 `latin1` byte round-tripping without UTF-8 replacement character `U+FFFD` substitution, BOM stripping, trailing-newline trimming, or `Revision History` section removal) and returns `sha256:<64-lowercase-hex>`.
2. **Unification Across `pdac-graph.ts` and `bdd-runner.ts`**:
   - `packages/core/src/verifiers/pdac-graph.ts` MUST compute node digests exclusively via raw-LF `contentDigestBytes` when reading files from disk, eliminating `extractSemanticContent`, `computeCanonicalSha256`, and dual `digest` / `rawDigest` fallback comparisons.
   - `packages/core/src/verifiers/bdd-runner.ts` (`computeLfSha256` / feature disk attestation) MUST delegate to the same raw-LF byte normalization (`/\r\n?/g` -> `\n` over raw bytes) so `.feature` attestation hashes match Windows CRLF, classic CR, and POSIX LF checkouts identically.
3. **Separation of `aisdlc pdac recite` from `aisdlc check --fix`**:
   - `packages/cli/src/commands/check.ts` (`runAutoFix`) MUST NOT invoke `syncPdacDigests` or mutate any recorded citation digest during `aisdlc check --fix`; stale citations (`PRODUCT061`) MUST remain untouched until explicitly refreshed by an operator.
   - `@aisdlc/cli` MUST expose `aisdlc pdac recite [target]` (with `-r, --root <path>`, `--dry-run`, and `--json` / `-F, --format <format>`) to explicitly recompute and rewrite recorded `sha256:<64-hex>` citation pins from current raw-LF artifact bytes, refusing mutating execution on protected branches (`main`, `master`, `release/*`).
4. **Step 5 Self-Migration**:
   - During Step 5 of `CHG-083`, this requirement MUST be migrated to `product/requirements/functional/fr-083-02-raw-lf-digest-and-pdac-recite.md` (`type: functional-requirement`, `derived-from: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` citing `SB-083-*`).

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE @automated @regression
Feature: RFC 0038 Raw LF Byte SHA-256 Digest Unification and Explicit Recite Command
  As a release or CI engineer
  I want SHA-256 digests computed over raw LF-normalized bytes and refreshed exclusively via "aisdlc pdac recite"
  So that Windows/Linux checkouts produce identical hashes and "aisdlc check --fix" never masks upstream specification drift

  @nominal
  Scenario: Raw LF byte digest produces identical sha256 pins across pdac-graph and bdd-runner and refreshes via aisdlc pdac recite
    Given an upstream artifact modified legitimately on a working branch
    When the operator runs "aisdlc pdac recite"
    Then downstream citation digests are updated to the exact "sha256:<64-lowercase-hex>" over raw LF-normalized bytes
    And subsequent "aisdlc verify pdac" reports 0 stale or invalid digests

  @boundary
  Scenario Outline: Line-ending and byte-sequence edge cases normalize identically under RFC 0038
    Given file bytes containing "<byte_sequence>"
    When "contentDigestBytes" computes the digest in "pdac-graph.ts" and "bdd-runner.ts"
    Then the resulting "sha256:<64-hex>" matches "<expected_equivalence>"

    Examples:
      | byte_sequence                                             | expected_equivalence                                              |
      | Windows CRLF (0x0D 0x0A) line endings                     | byte-for-byte identical to POSIX LF (0x0A) file digest            |
      | lone carriage return CR (0x0D) without LF                 | normalized to LF (0x0A) with identical digest                     |
      | UTF-8 BOM prefix or trailing Revision History prose       | preserved verbatim in raw bytes without silent section stripping  |
      | non-UTF8 raw byte sequence (0xFF 0xFE) with CRLF          | normalized in latin1 byte space without U+FFFD replacement        |

  @invalid
  Scenario: Running aisdlc check --fix does not silently overwrite stale citation digests and recite refuses protected branches
    Given a consumer specification carrying a stale "sha256:<64-hex>" pin after an upstream edit
    When "aisdlc check --fix" executes on a working branch or "aisdlc pdac recite" is invoked on "main"
    Then "aisdlc check --fix" leaves the stale citation pin unchanged on disk
    And "aisdlc pdac recite" on "main" exits non-zero without modifying any file
```

## Rationale

Enforces deterministic PDaC v0.3 core governance.


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
