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
quality-attribute: security
applies-to:
  - UC-001
verification:
  - scenario-ref: SB-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
---

<!--
citations:
  - id: ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE
    digest: sha256:fbc0391f17248f9312f3fba08d613fc0311a3640e94ac95d56a0e0ed171433dd
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:64a99598f8919a0842d59e9ef43d0d9bc00282eb3c2efb7bc8de377891c7fc24
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:044d83c22d3d38c3f8ace394d1583639902a06e1f7b043996828f5ca27893935
  - id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
    digest: sha256:8a019d20c4d21f98c8715d60b7c18d79f1c477b896bacbf6c975ac0d27efe2f9
  - id: FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
    digest: sha256:5663764749746170278ac7f334043c37ea9f7cc91f7a397a2509f36dce51cafe
-->

# SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement

## 1. Technical Control Statement
Transitional ratchet evaluation (`pdac-v5-ratchet.json`) and mutating PDaC CLI commands (`aisdlc migrate`, `aisdlc pdac recite`) MUST enforce strict anti-bypass authorization and filesystem jailing:
1. **Immutable Compiled `ReadonlySet` + Git-Base Subset + Gate 10 Guard (`CWE-284`, `BR-083-02`)**: `@aisdlc/core` MUST validate `pdac-v5-ratchet.json` against a closed schema (`AISDLC004` and `AISDLC008` keys only), verify every entry against an **immutable compiled `ReadonlySet<string>`** of the pre-`CHG-083` legacy IDs (`49` `UC-*` and `82` requirement IDs, zero `*-083-*` IDs), enforce **monotonic subset verification** ($E_{\text{curr}} \subseteq E_{\text{base}}$ per rule against the Git base revision of `pdac-v5-ratchet.json` when available so pruned IDs cannot re-enter), and register `pdac-v5-ratchet.json` in Gate 10 `progressive-friction.ts` (`PROTECTED_BYPASS_PATTERNS`).
2. **All-Ancestor `realpathSync` Walk & Explicit `.git/` Denylist (`CWE-22`, `CWE-59`)**: For every `[target]` argument, scanned Markdown/YAML path, backup destination, and two-step `<id.toLowerCase()>.md` rename path in `aisdlc migrate` and `aisdlc pdac recite`, `fs-jail` MUST walk and `fs.realpathSync`-resolve **all existing ancestor directories** down to the leaf (catching intermediate directory symlinks and Windows NTFS junctions before creating or renaming leaf files), confirm strict containment inside `realRoot = fs.realpathSync(repoRoot)` (`resolved === realRoot || resolved.startsWith(realRoot + path.sep)`), AND enforce an **explicit `.git/` denylist after `realpathSync`** so writes/renames can never target `.git/hooks/`, `.git/config`, or any `.git/` subpath.
3. **Strict Identifier Sanitization Before Filename Derivation**: Before deriving `<id.toLowerCase()>.md` during migration renames, the engine MUST validate `id` against `^[A-Z0-9]+(-[A-Z0-9]+)*$` so malicious frontmatter `id` strings containing `/`, `\`, `\0`, or `..` are rejected before any filesystem call.

## 2. Upstream Traceability & Step 5 Self-Migration Contract
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE`, `UC-083-PDAC-V03-CORE`, `BR-083-02-MONOTONIC-RATCHET-INVARIANT`, `FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS`, `FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET`.
- **Step 5 Self-Migration to `QR`-Aligned `SEC-REQ-*`**: During Step 5 of `CHG-083`, migrate this file to `security/requirements/sec-req-083-03-shrink-only-ratchet-and-fs-confinement.md` conforming to closed `QR`-aligned `schemas/security/security-req.schema.json` with `quality-attribute: governance-access-control`, `applies-to: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` referencing `SB-083-*`, YAML frontmatter `citations:`, and canonical `## Requirement` / `## Measurement` headings outside `pdac-v5-ratchet.json`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT @security @mitigation @automated @regression @ratchet-fs-confinement
Feature: Immutable Shrink-Only v5 Ratchet Enforcement and Repository-Root Filesystem Confinement
  As a Security Officer
  I want pdac-v5-ratchet.json governed by an immutable ReadonlySet, Git-base subset check, and Gate 10 friction guard with ancestor-aware fs-jail confinement
  So that rogue agents cannot expand or re-inflate the ratchet or escape into out-of-root or ".git/" paths via symlinks or NTFS junctions

  @nominal
  Scenario: Monotonic legacy ratchet pruning and ancestor-confined migration succeed without touching ".git/" or escaping repoRoot
    Given "pdac-v5-ratchet.json" is a strict subset of both the compiled legacy "ReadonlySet" and the Git base revision for "AISDLC004" and "AISDLC008"
    And all ancestor and leaf specification paths under "product/", "security/", and "privacy/" resolve inside "realRoot" outside ".git/"
    When "aisdlc migrate" and "aisdlc verify all" execute on a non-protected working branch
    Then case-safe "<id.toLowerCase()>.md" renames and backups remain strictly inside "realRoot" and outside ".git/"
    And global verification passes with zero "*-083-*" artifacts exempted in "pdac-v5-ratchet.json"

  @boundary
  Scenario Outline: Ratchet privilege-escalation mutations, ancestor symlink/junction escapes, and ".git/" targets fail closed
    Given an adversarial input "<attack_vector>"
    When "<target_command>" runs
    Then execution fails closed with "<rejection_outcome>" and modifies zero unauthorized files

    Examples:
      | attack_vector                                                               | target_command     | rejection_outcome                                      |
      | appending "UC-083-PDAC-V03-CORE" or "SEC-REQ-083-01" outside ReadonlySet    | aisdlc verify all  | compiled ReadonlySet violation blocks gate with exit 1 |
      | re-adding a legacy UC-* ID that was already pruned in Git base revision     | aisdlc verify all  | E_curr subset-of E_base check blocks gate with exit 1  |
      | unapproved modification to protected "pdac-v5-ratchet.json"                 | aisdlc verify friction | Gate 10 PROTECTED_BYPASS_PATTERNS flags violation  |
      | ancestor directory symlink or Windows NTFS junction escaping repoRoot       | aisdlc migrate     | ancestor realpathSync walk aborts before leaf write    |
      | direct path or symlink resolving inside ".git/hooks/pre-commit"             | aisdlc pdac recite | explicit post-realpath ".git/" denylist aborts write   |
      | frontmatter id "../../evil" encountered during lowercase filename rename    | aisdlc migrate     | invalid identifier rejected before any fs.rename call  |

  @invalid
  Scenario: Corrupted or schema-violating pdac-v5-ratchet.json fails closed rather than disabling AISDLC004 or AISDLC008
    Given "pdac-v5-ratchet.json" contains malformed JSON, non-string IDs, or an unauthorized "PRODUCT002" exemption key
    When "aisdlc verify pdac" evaluates the repository
    Then the verifier rejects the tampered ratchet file and exits with non-zero status "1"
```
