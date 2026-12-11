---
id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
type: functional-requirement
title: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate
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
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:68e26e990190f46942b3eebd8d0073c394f79c480d4968fe1c359b8f13fe9540
-->
## Requirement

# FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate

## 1. Normative Specification
1. **Mechanical Repository & Reference-Example Migration (`aisdlc migrate` + `aisdlc pdac recite`) in `#256`**:
   - During Step 5 of `CHG-083` (`#256`), `aisdlc migrate` (with timestamped backup and protected-branch guard) + `aisdlc pdac recite` MUST mechanically migrate both the **root repository's `138` pre-`CHG-083` PDaC/QR-governed artifacts** (excluding `examples/` and `3` `ACT-THREAT-*` threat actors: `4 ACT-*`, `1 JRN-*`, `3 BC-*`, `3 BR-*`, `48 UC-*` [`35 active` + `13 draft`], `55 FR-*`, `0 QR-*`, `22 SEC-REQ-*`, `2 PRIV-REQ-*`) AND, via `aisdlc migrate -r examples/sentinel-core` + `aisdlc pdac recite -r examples/sentinel-core`, the **isolated `examples/sentinel-core/` workspace's `8` governed artifacts** (`2 ACT-*`, `1 JRN-*`, `1 BR-*`, `1 UC-*` [`UC-STREAM-TELEMETRY`], `1 FR-*`, `1 QR-*`, `1 SEC-REQ-*`, `0 PRIV-REQ-*`; validated separately by `pnpm run verify:example`) so that:
     - Legacy closed-schema-breaking frontmatter properties (`version`, `schema-version`, `supersedes`, `superseded-by`, `category`, `verifiable-by`, `acceptance-format`, `cucumber-tags`, `enforce-bdd-variants`, `role-type`, `in-context`, `derives-from`, `persona`, `related-use-cases`, etc.) are transformed deterministically into valid `v1alpha2` / `QR`-aligned frontmatters,
     - Artifact filenames align to `<id.toLowerCase()>.md` via two-step case-safe rename (`PRODUCT101` = 0 warnings) and `##` body headings conform to the closed homogeneous `en` or `es` table (`PRODUCT009` = 0 errors, `AISDLC001` = 0 errors),
     - Existing `FR-*`, `QR-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts receive valid `v1alpha2` `verification` entries (`{ id, scenario }`) and `applies-to`/`quality-attribute` mappings so **all `25` post-`083` root `SEC-REQ-*` (`22` legacy + `3` `SEC-REQ-083-*`), `3` post-`083` root `PRIV-REQ-*` (`2` legacy + `1` `PRIV-REQ-083-01`), and `1` `examples/sentinel-core/` `SEC-REQ-*` validate with 0 PDaC errors immediately**,
     - All citation digests across `specs/`, `product/`, `security/`, `privacy/`, `architecture/`, and `examples/sentinel-core/` are re-pinned to RFC 0038 raw-LF SHA-256 digests.
2. **Immediate Global Blocking & Shrink-Only `pdac-v5-ratchet.json`**:
   - `aisdlc verify all` (for the root repository, excluding `examples/`) and `pnpm run verify:example` (for `examples/sentinel-core/`) MUST immediately block on any of the 50 non-OpenSpec `PRODUCT*` errors (and stale citation drift) or `AISDLC001`–`003` errors across 100% of governed files on `feat/v5-pdac-deterministic-validation`.
   - Root `pdac-v5-ratchet.json` MUST record ONLY the root repository's pre-existing **`48` legacy `UC-*` IDs** (for `AISDLC004`) and **`79` legacy requirement IDs** (`55 FR-* + 0 QR-* + 22 SEC-REQ-* + 2 PRIV-REQ-*` for `AISDLC008`), while `examples/sentinel-core/pdac-v5-ratchet.json` records ONLY its **`1` legacy `UC-*` ID** (`UC-STREAM-TELEMETRY`) and **`3` legacy requirement IDs** (`1 FR-* + 1 QR-* + 1 SEC-REQ-*`), enforcing a strict monotonic shrink-only check:
     - Any unlisted artifact (including `UC-083`, `SEC-REQ-083-*`, `PRIV-REQ-083-01`, and any newly created or touched artifact) MUST pass `AISDLC004` and `AISDLC008` with 0 errors,
     - Adding new IDs or increasing counts above the frozen ceiling in `pdac-v5-ratchet.json` MUST fail verification,
     - Formalized legacy IDs (delivered in `#254` and `#257`) MUST be pruned monotonically until `pdac-v5-ratchet.json` reaches `0` entries prior to merging `feat/v5-pdac-deterministic-validation` into `main`.
3. **Native PDaC v0.3 Authoring for `UC-083` (Outside `pdac-v5-ratchet.json`)**:
   - In Step 5 of `CHG-083`, `UC-083-PDAC-V03-CORE`, `BR-083-01-DETERMINISTIC-PDAC-CONTRACT`, `BR-083-02-MONOTONIC-RATCHET-INVARIANT`, `FR-083-01`..`FR-083-05`, `SEC-REQ-083-01`..`03`, and `PRIV-REQ-083-01` MUST be migrated to native PDaC v0.3 / `QR`-aligned files, accompanied by `TERM-083-*` (`domain/terms/`), `LC-083-*` (`domain/lifecycles/`, with 1 initial + intermediate + single-polarity `[NOMINAL]` & `[FAIL]` terminals), and `SB-083-*` (`behaviours/`, declaring `[COVERS: NOMINAL]` and `[COVERS: FAIL-j]` under `## Intent`, covering `LC-083-*` transitions, and referenced via `verification[].scenario-ref` across `FR-083-01`..`05`, `SEC-REQ-083-01`..`03`, and `PRIV-REQ-083-01`), with **zero** `083` IDs in `pdac-v5-ratchet.json`.

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET @automated @regression
Feature: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate
  As a Product Owner or Tech Lead governing the v5 transition
  I want mechanical migration of all 138 root and 8 example legacy artifacts paired with global PDaC blocking and shrink-only ratchets
  So that "verify:all" and "verify:example" are strictly green on "feat/v5-pdac-deterministic-validation" from Ola 0 while preventing any new unformalized specs

  @nominal
  Scenario: Mechanical migration aligns 138 root and 8 example legacy artifacts and UC-083 validates natively outside pdac-v5-ratchet.json
    Given the root repository contains 138 pre-existing v4 product, security, and privacy artifacts plus CHG-083 specs and "examples/sentinel-core/" contains 8 legacy artifacts
    When "aisdlc migrate" and "aisdlc pdac recite" execute on root and "-r examples/sentinel-core" followed by "aisdlc verify all" and "pnpm run verify:example"
    Then all 138 migrated root artifacts, 8 migrated example artifacts, and "UC-083" pass all 50 non-OpenSpec "PRODUCT*" validators and "AISDLC001" through "AISDLC003" with 0 errors
    And all 25 root "SEC-REQ-*", 3 root "PRIV-REQ-*", and 1 example "SEC-REQ-*" report 0 PDaC errors
    And "UC-083", "TERM-083-*", "LC-083-*", "SB-083-*", "BR-083-*", "FR-083-*", "SEC-REQ-083-*", and "PRIV-REQ-083-01" pass "AISDLC004" and "AISDLC008" with 0 entries in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Shrink-only pdac-v5-ratchet.json enforces monotonic reduction across waves
    Given root "pdac-v5-ratchet.json" initially records 48 legacy "UC-*" IDs and 79 legacy requirement IDs
    When "<ratchet_mutation>" occurs in a subsequent commit
    Then "aisdlc verify pdac" returns "<gate_outcome>"

    Examples:
      | ratchet_mutation                                                       | gate_outcome |
      | 1 legacy UC-* is formalized with LC-* and SB-* and removed from ratchet | PASS         |
      | pdac-v5-ratchet.json reaches 0 UC-* and 0 requirement entries           | PASS         |
      | a newly created UC-084-* ID is appended to pdac-v5-ratchet.json         | FAIL         |
      | a previously removed legacy UC-* ID is re-added to pdac-v5-ratchet.json | FAIL         |

  @invalid
  Scenario: New or modified artifact outside pdac-v5-ratchet.json lacking [PRE-k]/[FAIL-j] or scenario-ref blocks verify:all immediately
    Given a newly authored "UC-*" or "FR-*" artifact not present in the frozen legacy ratchet snapshot
    And the artifact omits "[FAIL-j -> PRE-k | BR-*]" or uses inline prose instead of "verification[].scenario-ref"
    When "aisdlc verify all" runs
    Then verification fails immediately with "AISDLC004" or "AISDLC008" and exit code "1"
```

## Rationale

Enforces deterministic PDaC v0.3 core governance.


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
