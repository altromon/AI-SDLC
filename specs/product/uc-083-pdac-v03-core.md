---
id: UC-083-PDAC-V03-CORE
type: use-case
title: Enforce Deterministic PDaC v0.3 Core Validation, Bilingual Contracts, and QR Security-Privacy Parity
status: active
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
  - ACT-PRODUCT-OWNER
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
  - BR-083-01-DETERMINISTIC-PDAC-CONTRACT
  - BR-083-02-MONOTONIC-RATCHET-INVARIANT
---


# UC-083-PDAC-V03-CORE: Enforce Deterministic PDaC v0.3 Core Validation, Bilingual Contracts, and QR Security-Privacy Parity

## Summary
As an ACT-HUMAN-ENGINEER
I want `@aisdlc/core` and `@aisdlc/cli` to enforce the closed PDaC v0.3 (`v1alpha2`) schema family, `QR-*`-aligned `SEC-REQ-*`/`PRIV-REQ-*` contracts, RFC 0038 raw-LF SHA-256 digests with explicit `aisdlc pdac recite`, all 50 non-OpenSpec `PRODUCT*` validators (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`, with RFC 6901 JSON Pointers), AI-SDLC policies `AISDLC001`–`004` and `AISDLC008` (homogeneous `en`/`es` bilingualism, 4-role single-polarity deadlock-free `LC-*` topology, 1:1 `[FAIL -> PRE | BR]` and `[COVERS: NOMINAL | FAIL-j]` `SB-*` coverage, and zero `*_KEYWORDS` or untagged fallbacks), and mechanical repository migration with a shrink-only `pdac-v5-ratchet.json`
To guarantee platform-independent, zero-heuristic structural and cryptographic product governance across `verify:all` and `verify:example` immediately on `feat/v5-pdac-deterministic-validation` while preserving 100% upstream `prodshape v1alpha2` compatibility.

## Preconditions
- `[PRE-1]` The workspace contains Markdown product artifacts (`product/` / `specs/product/`), isolated security/privacy requirements (`security/` / `specs/security/`, `privacy/` / `specs/privacy/`), and JSON schemas under `schemas/`.
- `[PRE-2]` Every schema in `schemas/product/` resolves shared `$defs` against `urn:product-definition-as-code:schema:common:v1alpha2` in Ajv Draft 2020-12.
- `[PRE-3]` Active branch is a non-protected working branch (`feat/CHG-083-pdac-v03-core` targeting `feat/v5-pdac-deterministic-validation`) when running mutating `aisdlc migrate` or `aisdlc pdac recite` operations.
- `[PRE-4]` Pre-existing legacy artifacts are inventoried separately for the root repository (`138` governed artifacts excluding `examples/` and `ACT-THREAT-*`: `4` `ACT-*`, `1` `JRN-*`, `3` `BC-*`, `3` `BR-*`, `48` `UC-*` [`35` `active` + `13` `draft`], `55` `FR-*`, `0` `QR-*`, `22` `SEC-REQ-*`, `2` `PRIV-REQ-*` -> `48` legacy `UC-*` and `79` legacy requirements) and for `examples/sentinel-core/` (`8` governed artifacts: `2` `ACT-*`, `1` `JRN-*`, `1` `BR-*`, `1` `UC-*`, `1` `FR-*`, `1` `QR-*`, `1` `SEC-REQ-*` -> `1` legacy `UC-*` and `3` legacy requirements) prior to `#254` and `#257` formalization.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs `aisdlc migrate` and `aisdlc pdac recite` on the root repository (and `-r examples/sentinel-core` for the isolated example workspace) to align schemas, artifact frontmatters, lowercase filenames (`<id.toLowerCase()>.md`), homogeneous `en` or `es` `##` headings, and raw-LF SHA-256 digests.
2. `@aisdlc/core` loads the closed `v1alpha2` schema registry (`common.schema.json` + 11 product artifact schemas + `verification-evidence.schema.json` + `citation-sidecar.schema.json` + `product-change.schema.json` + `config.schema.json`) alongside `QR-*`-aligned `security-req.schema.json` and `privacy-req.schema.json`.
3. `@aisdlc/core` computes SHA-256 digests strictly over raw file bytes after CRLF and lone CR byte normalization to LF (`/\r\n?/g` -> `\n`, RFC 0038) across both `pdac-graph.ts` and `bdd-runner.ts`, without stripping body sections and without refreshing digests during `aisdlc check --fix`.
4. `@aisdlc/core` strips fenced code blocks and HTML comments before Markdown section/token scanning, then executes the 50 non-OpenSpec `PRODUCT*` validators (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`, emitting RFC 6901 JSON Pointers in `field` and sorting diagnostics deterministically by Unicode code point) and the 5 AI-SDLC v5 policy validators (`AISDLC001` homogeneous `en`/`es` headings and `SB-*` clause keywords, `AISDLC002` 4-role `LC-*` topology with single-polarity `[<STATE-ID> -> NOMINAL | FAIL]` tags on `terminal: true` states in `State Semantics` / `Semántica de Estados`, `AISDLC003` `LC-*` liveness without deadlocks, `AISDLC004` `[PRE-k]` / `[FAIL-j -> PRE-k | BR-*]` and `[COVERS: NOMINAL | FAIL-j]` 1:1 `SB-*` coverage, and `AISDLC008` executable `verification[].scenario-ref` + `SEC-REQ`/`PRIV-REQ` = `QR` parity without `*_KEYWORDS` or untagged fallbacks).
5. `aisdlc verify all` enforces global zero-error blocking across 100% of root repository artifacts (all `25` root `SEC-REQ-*` [`22` legacy + `3` `SEC-REQ-083-*`] and `3` root `PRIV-REQ-*` [`2` legacy + `1` `PRIV-REQ-083-01`] passing with 0 PDaC errors, and `pnpm run verify:example` verifying `examples/sentinel-core/`), honoring `pdac-v5-ratchet.json` strictly as a shrink-only allowlist (`48` root legacy `UC-*` and `79` root legacy requirements; `1` `UC-*` and `3` requirements in `examples/sentinel-core/`) on `AISDLC004`/`AISDLC008` while requiring `UC-083` (`TERM-083-*`, `LC-083-*`, `SB-083-*`, `BR-083-*`, `FR-083-*`, `SEC-REQ-083-*`, `PRIV-REQ-083-01`) to pass 100% natively outside the ratchet.

## Failure Conditions
- **Alternative Flow A (Explicit Citation Refresh via `aisdlc pdac recite`)**:
  - When an upstream artifact's raw-LF bytes legitimately change (`PRODUCT061`), the operator runs `aisdlc pdac recite [target]` to re-pin downstream `sha256:<64-hex>` digests deterministically; running `aisdlc check --fix` leaves stale citation digests untouched so drift remains visible.
- **Failure Conditions (`[FAIL-j -> PRE-k | BR-*]`)**:
  - `[FAIL-1 -> PRE-1]` Unparseable YAML frontmatter, forbidden YAML aliases/anchors/duplicate keys, closed-schema violations, or missing/out-of-order `##` sections emit `PRODUCT001`–`PRODUCT009` (with RFC 6901 JSON Pointer on `PRODUCT002`/`PRODUCT050`) and exit `1`.
  - `[FAIL-2 -> PRE-3]` Invoking `aisdlc migrate` (non-dry-run) or `aisdlc pdac recite` on a protected branch (`main`, `master`, `release/*`) aborts before writing any file.
  - `[FAIL-3 -> BR-083-01-DETERMINISTIC-PDAC-CONTRACT]` Mixed `en`/`es` `##` headings (`AISDLC001`), `LC-*` missing initial/intermediate/`[NOMINAL]`/`[FAIL]` terminal states (`AISDLC002`), non-terminal `LC-*` states without a path to a terminal state (`AISDLC003`), `UC-*` missing `[PRE-k]` or `[FAIL-j -> PRE-k | BR-*]` 1:1 `SB-*` coverage (`AISDLC004`), or non-ratcheted requirements lacking `verification[].scenario-ref` (`AISDLC008`) block verification with exit `1`.
  - `[FAIL-4 -> BR-083-02-MONOTONIC-RATCHET-INVARIANT]` Any attempt to add a new or modified artifact ID (including `UC-083` or future `CHG-*` artifacts) to `pdac-v5-ratchet.json` or to re-introduce a previously pruned legacy ID blocks `verify:all` with exit `1`.

## 5. Non-Functional Constraints
- **Platform-Independent Determinism**: Digest calculation (raw LF bytes), diagnostic ordering (Unicode code points on `file`, `line`, `entry`, `code`, `field`, `target`, `artifact`, `change`), and JSON output (`--json` / `--format json`) MUST be byte-identical across Windows (CRLF) and POSIX (LF) environments.
- **Upstream Schema Compatibility**: `schemas/product/*.schema.json` (including `domain-lifecycle.schema.json`) MUST remain 100% compatible with upstream `juangcarmona/productshape` `schemas/v1alpha2/`.
- **Step 5 Self-Migration Mandate**: In Step 5 of `CHG-083`, `UC-083-PDAC-V03-CORE` MUST be migrated to `product/use-cases/uc-083-pdac-v03-core.md` under the 7 canonical PDaC sections (`Goal`, `Trigger`, `Preconditions`, `Main Flow`, `Alternative Flows`, `Failure Conditions`, `Postconditions`) together with `TERM-083-*`, `LC-083-*`, and `SB-083-*` so `UC-083` validates with 0 `PRODUCT*` and 0 `AISDLC*` diagnostics outside `pdac-v5-ratchet.json`.

## 6. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@UC-083-PDAC-V03-CORE @automated @regression
Feature: Deterministic PDaC v0.3 Core Validation, Bilingual Contracts, and QR Security-Privacy Parity
  As a human engineer or AI agent operating AI-SDLC
  I want deterministic PDaC v0.3 schemas, raw-LF SHA-256 digests, 50 non-OpenSpec PRODUCT* validators, and AISDLC001-004/008 policies enforced in verify:all
  So that product, security, and privacy specifications cannot drift or rely on keyword heuristics

  @nominal
  Scenario: Repository validates cleanly under PDaC v0.3 core with native UC-083 model and zero SEC-REQ or PRIV-REQ errors
    Given "schemas/product/" installs the closed PDaC v1alpha2 schemas and "security-req.schema.json" plus "privacy-req.schema.json" follow the QR contract
    And "aisdlc migrate" and "aisdlc pdac recite" align repository artifacts to raw-LF SHA-256 digests and homogeneous bilingual headings
    And "UC-083-PDAC-V03-CORE" is modeled natively with "TERM-083-*", "LC-083-*", and "SB-083-*" outside "pdac-v5-ratchet.json"
    When "aisdlc verify all" executes on "feat/v5-pdac-deterministic-validation"
    Then all 50 non-OpenSpec "PRODUCT*" validators and "AISDLC001" through "AISDLC004" plus "AISDLC008" report 0 blocking errors
    And all 25 root "SEC-REQ-*" and 3 root "PRIV-REQ-*" artifacts pass verification with 0 PDaC errors

  @boundary
  Scenario Outline: Explicit recite command and shrink-only v5 ratchet handle boundary transitions deterministically
    Given a workspace state with "<boundary_condition>"
    When "<command>" runs against the repository
    Then the verifier produces "<expected_outcome>"

    Examples:
      | boundary_condition                                                     | command              | expected_outcome                                                              |
      | CRLF and lone CR line endings in cited Markdown artifact               | aisdlc verify pdac   | raw-LF byte SHA-256 matches POSIX LF digest identically                       |
      | stale citation digest after legitimate upstream spec edit              | aisdlc check --fix   | digest is not silently rewritten and stale status remains visible             |
      | stale citation digest refreshed explicitly by operator                 | aisdlc pdac recite   | downstream YAML citation digest updates to exact raw-LF sha256:<64-hex>       |
      | legacy UC formalized in follow-up increment and removed from ratchet   | aisdlc verify all    | ratchet shrinks monotonically and blocks re-addition of the formalized ID     |

  @invalid
  Scenario: Violations of closed schemas, mixed bilingual headings, lifecycle deadlocks, or unratcheted missing scenario-ref block verification
    Given an unratcheted product model containing mixed EN/ES headings, a deadlocked LC state, or a missing "[FAIL-j -> PRE-k | BR-*]" mapping
    When "aisdlc verify pdac --json" executes
    Then deterministic diagnostics are emitted in Unicode code-point order with RFC 6901 JSON Pointers where applicable
    And the command exits with non-zero status "1"
```


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
