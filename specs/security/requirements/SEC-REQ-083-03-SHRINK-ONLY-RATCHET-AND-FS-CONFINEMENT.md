---
id: SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
type: security-requirement
title: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: authorization
mitigates-abuse-case:
  - ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE
compliance-references:
  - OWASP-ASVS-V1.14
  - OWASP-ASVS-V4.1
  - OWASP-ASVS-V12.3
  - CWE-22-Improper-Limitation-of-a-Pathname-to-a-Restricted-Directory
  - CWE-59-Improper-Link-Resolution-Before-File-Access
  - CWE-284-Improper-Access-Control
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@ratchet-fs-confinement'
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE
    digest: sha256:f64319639c7c235452187cc3388f7d11a35b46f8808a2b1edc8c641b028aff14
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:cf1b2fc1e75d8b65a73e01522a75b48deba18c5e7d5a650f1215a28d03838ca0
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:c9462b90cabfc71a6acdadbd7715d523498a4442edd0622ab6268503a4c21302
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:114b78fcea57e2f19aec9c061513ddd0fd772c32eed4b74719e0ff73a39a0509
-->

# SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement

## 1. Technical Control Statement
Transitional ratchet evaluation (`pdac-v5-ratchet.json`) and mutating PDaC CLI commands (`aisdlc migrate`, `aisdlc pdac recite`) MUST enforce strict anti-bypass authorization and filesystem jailing:
1. **Frozen Ceiling & Rule-Scoped Shrink-Only Ratchet (`CWE-284`, `BR-083-02`)**: `@aisdlc/core` MUST validate `pdac-v5-ratchet.json` against a closed schema permitting exemptions ONLY for `AISDLC004` and `AISDLC008` and ONLY for a subset of the frozen pre-`CHG-083` legacy baseline (`<= 49` legacy `UC-*` IDs and `<= 82` legacy requirement IDs). Any attempt to add an unlisted/new ID (including any `*-083-*` artifact), exceed recorded baseline counts, re-add a previously pruned ID, or exempt `PRODUCT*` / `AISDLC001`–`003` codes MUST fail verification closed with exit code `1`.
2. **Canonical `repoRoot` Confinement (`fs-jail`) & Symlink Escape Defense (`CWE-22`, `CWE-59`)**: Every `[target]` argument, discovered Markdown/YAML path, backup destination, and two-step `<id.toLowerCase()>.md` rename path in `aisdlc migrate` and `aisdlc pdac recite` MUST resolve `fs.realpathSync` (on existing files and parent directories for writes/renames) and confirm strict containment inside `fs.realpathSync(repoRoot)` (`resolved.startsWith(realRoot + path.sep)`), rejecting `..` traversal, sibling-prefix escapes (`/repo-evil`), null bytes, and symlinks/junctions pointing outside `repoRoot` or into `.git/`.
3. **Strict Identifier Sanitization Before Filename Derivation**: Before deriving `<id.toLowerCase()>.md` during migration renames, the engine MUST validate `id` against `^[A-Z0-9]+(-[A-Z0-9]+)*$` so malicious frontmatter `id` strings containing `/`, `\`, or `..` can never escape their parent artifact directory.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream Citations (LF SHA-256)**:
  - `ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE`: `sha256:f64319639c7c235452187cc3388f7d11a35b46f8808a2b1edc8c641b028aff14`
  - `UC-083-PDAC-V03-CORE`: `sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0`
  - `BR-083-02-MONOTONIC-RATCHET-INVARIANT`: `sha256:cf1b2fc1e75d8b65a73e01522a75b48deba18c5e7d5a650f1215a28d03838ca0`
  - `FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS`: `sha256:c9462b90cabfc71a6acdadbd7715d523498a4442edd0622ab6268503a4c21302`
  - `FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET`: `sha256:114b78fcea57e2f19aec9c061513ddd0fd772c32eed4b74719e0ff73a39a0509`
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-03-shrink-only-ratchet-and-fs-confinement.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: governance-access-control`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT @security @mitigation @automated @regression @ratchet-fs-confinement
Feature: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement
  As a Security Officer
  I want pdac-v5-ratchet.json locked to a shrink-only legacy subset and mutating migrate/recite paths jailed inside repoRoot
  So that rogue agents cannot exempt new unverified specs from quality gates or overwrite host files via path traversal or symlinks

  @nominal
  Scenario: Valid legacy ratchet pruning and confined in-repo migration succeed without escaping repoRoot
    Given "pdac-v5-ratchet.json" contains only a shrinking subset of the frozen pre-CHG-083 legacy IDs for "AISDLC004" and "AISDLC008"
    And all specification paths under "product/", "security/", and "privacy/" resolve inside canonical "repoRoot"
    When "aisdlc migrate" and "aisdlc verify all" execute on a non-protected working branch
    Then case-safe "<id.toLowerCase()>.md" renames and timestamped backups remain strictly inside "repoRoot"
    And global verification passes with zero "*-083-*" artifacts exempted in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Ratchet privilege-escalation mutations and filesystem escape vectors are blocked closed
    Given an adversarial input "<attack_vector>"
    When "<target_command>" runs
    Then execution fails closed with "<rejection_outcome>" and modifies zero out-of-root files

    Examples:
      | attack_vector                                                               | target_command     | rejection_outcome                                      |
      | appending "UC-083-PDAC-V03-CORE" or "SEC-REQ-083-01" to pdac-v5-ratchet.json | aisdlc verify all  | ratchet expansion violation blocks gate with exit 1    |
      | adding an exemption key for "PRODUCT002" or "AISDLC001" in ratchet JSON     | aisdlc verify all  | closed ratchet schema violation blocks gate with exit 1|
      | passing "../../etc/passwd" or sibling "/repo-evil/spec.md" to recite target | aisdlc pdac recite | path traversal rejected outside canonical repoRoot     |
      | symlink inside "specs/product/" pointing to ".git/hooks/pre-commit"         | aisdlc migrate     | symlink escape rejected via realpathSync confinement   |
      | frontmatter id "../../evil" encountered during lowercase filename rename    | aisdlc migrate     | invalid identifier rejected before any fs.rename call  |

  @invalid
  Scenario: Corrupted or tampered pdac-v5-ratchet.json fails closed rather than disabling AISDLC004 or AISDLC008
    Given "pdac-v5-ratchet.json" contains malformed JSON, non-string IDs, or re-introduces a pruned legacy ID
    When "aisdlc verify pdac" evaluates the repository
    Then the verifier rejects the tampered ratchet file and exits with non-zero status "1"
```
