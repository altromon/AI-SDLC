---
id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
type: requirement
title: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate
status: draft
version: 0.1.0
schema-version: '1.0'
category: functional
derives-from:
  - UC-083-PDAC-V03-CORE
  - BR-083-02-MONOTONIC-RATCHET-INVARIANT
verifiable-by: cucumber-bdd
acceptance-format: gherkin
enforce-bdd-variants: true
cucumber-tags:
  - '@FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET'
  - '@automated'
  - '@regression'
supersedes: null
superseded-by: null
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:cf1b2fc1e75d8b65a73e01522a75b48deba18c5e7d5a650f1215a28d03838ca0
---

# FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate

## 1. Normative Specification
1. **Mechanical Repository Migration (`aisdlc migrate` + `aisdlc pdac recite`) in `#256`**:
   - During Step 5 of `CHG-083` (`#256`), `aisdlc migrate` (with timestamped backup and protected-branch guard) + `aisdlc pdac recite` MUST mechanically migrate the repository's existing 150 artifacts (`10 ACT-*`, `2 JRN-*`, `3 BC-*`, `4 BR-*`, `49 UC-*`, `56 FR-*`, `1 QR-*`, `23 SEC-REQ-*`, `2 PRIV-REQ-*`) so that:
     - Legacy closed-schema-breaking frontmatter properties (`version`, `schema-version`, `supersedes`, `superseded-by`, `category`, `verifiable-by`, `acceptance-format`, `cucumber-tags`, `enforce-bdd-variants`, `role-type`, `in-context`, `derives-from`, `persona`, `related-use-cases`, etc.) are transformed deterministically into valid `v1alpha2` / `QR`-aligned frontmatters,
     - Artifact filenames align to `<id.toLowerCase()>.md` via two-step case-safe rename (`PRODUCT101` = 0 warnings) and `##` body headings conform to the closed homogeneous `en` or `es` table (`PRODUCT009` = 0 errors, `AISDLC001` = 0 errors),
     - Existing `FR-*`, `QR-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts receive valid `v1alpha2` `verification` entries (`{ id, scenario }`) and `applies-to`/`quality-attribute` mappings so **all 23 `SEC-REQ-*` and 2 `PRIV-REQ-*` artifacts validate with 0 PDaC errors immediately**,
     - All citation digests across `specs/`, `product/`, `security/`, `privacy/`, `architecture/`, and `examples/sentinel-core/` are re-pinned to RFC 0038 raw-LF SHA-256 digests.
2. **Immediate Global Blocking & Shrink-Only `pdac-v5-ratchet.json`**:
   - `aisdlc verify all` MUST immediately block on any `PRODUCT*` error (and stale citation drift) or `AISDLC001`–`003` error across 100% of the repository on `feat/v5-pdac-deterministic-validation`.
   - `pdac-v5-ratchet.json` MUST record ONLY the pre-existing `49` legacy `UC-*` IDs (for `AISDLC004`) and `82` legacy `FR-*`/`QR-*`/`SEC-REQ-*`/`PRIV-REQ-*` IDs (for `AISDLC008`), enforcing a strict monotonic shrink-only check:
     - Any unlisted artifact (including `UC-083` and any newly created or touched artifact) MUST pass `AISDLC004` and `AISDLC008` with 0 errors,
     - Adding new IDs or increasing counts in `pdac-v5-ratchet.json` MUST fail verification,
     - Formalized legacy IDs (delivered in `#254` and `#257`) MUST be pruned monotonically until `pdac-v5-ratchet.json` reaches `0` entries prior to merging `feat/v5-pdac-deterministic-validation` into `main`.
3. **Native PDaC v0.3 Authoring for `UC-083` (Outside `pdac-v5-ratchet.json`)**:
   - In Step 5 of `CHG-083`, `UC-083-PDAC-V03-CORE`, `BR-083-01-DETERMINISTIC-PDAC-CONTRACT`, `BR-083-02-MONOTONIC-RATCHET-INVARIANT`, and `FR-083-01`..`FR-083-05` MUST be migrated to native PDaC v0.3 files under `product/`, accompanied by `TERM-083-*` (`domain/terms/`), `LC-083-*` (`domain/lifecycles/`, with 1 initial + intermediate + `[NOMINAL]` & `[FAIL]` terminals), and `SB-083-*` (`behaviours/`, covering `UC-083` `[FAIL-j]` and `LC-083-*` transitions and referenced via `verification[].scenario-ref` in `FR-083-01`..`05`), with **zero** `083` IDs in `pdac-v5-ratchet.json`.

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET @automated @regression
Feature: Mechanical Repository Artifact Migration and Shrink-Only v5 Ratchet Gate
  As a Product Owner or Tech Lead governing the v5 transition
  I want mechanical migration of all 150 legacy artifacts paired with global PDaC blocking and a shrink-only ratchet
  So that "verify:all" is strictly green on "feat/v5-pdac-deterministic-validation" from Ola 0 while preventing any new unformalized specs

  @nominal
  Scenario: Mechanical migration aligns 150 existing artifacts and UC-083 validates natively outside pdac-v5-ratchet.json
    Given the repository contains 150 pre-existing v4 product, security, and privacy artifacts plus the CHG-083 specifications
    When "aisdlc migrate" and "aisdlc pdac recite" execute in Step 5 followed by "aisdlc verify all"
    Then all 150 migrated artifacts and "UC-083" pass "PRODUCT*" and "AISDLC001" through "AISDLC003" with 0 errors
    And all 23 "SEC-REQ-*" and 2 "PRIV-REQ-*" artifacts report 0 PDaC errors
    And "UC-083", "TERM-083-*", "LC-083-*", "SB-083-*", "BR-083-*", and "FR-083-*" pass "AISDLC004" and "AISDLC008" with 0 entries in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Shrink-only pdac-v5-ratchet.json enforces monotonic reduction across waves
    Given "pdac-v5-ratchet.json" initially records 49 legacy "UC-*" IDs and 82 legacy requirement IDs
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
