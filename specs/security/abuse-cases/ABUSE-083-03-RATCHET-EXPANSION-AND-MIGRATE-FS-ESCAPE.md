---
id: ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE
type: abuse-case
title: Unauthorized v5 Ratchet Expansion and Path Traversal Escape in Migrate or Recite
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-083-PDAC-V03-CORE
stride-category: elevation-of-privilege
mitigated-by:
  - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
asvs-controls:
  - V1.14 Configuration and Policy Architecture
  - V4.1 General Access Control Design
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:cf1b2fc1e75d8b65a73e01522a75b48deba18c5e7d5a650f1215a28d03838ca0
  - id: ACT-THREAT-ROGUE-AGENT
    digest: sha256:08719a09f2b35237b171efd150b1cbd40c3764e0ba41b70c796db314154b47a0
-->

# ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE: Unauthorized v5 Ratchet Expansion and Path Traversal Escape in Migrate or Recite

## 1. Attack Vector and Exploitation Mechanics
A rogue agent (`ACT-THREAT-ROGUE-AGENT`) or crafted repository input exploits transitional governance exemptions or mutating CLI file operations:
1. **Privilege Elevation via `pdac-v5-ratchet.json` Tampering (`CWE-284`, `CWE-863`)**: Appending newly authored IDs (`UC-083-*`, `FR-083-*`, `SEC-REQ-083-*`, or future `CHG-*` artifacts), re-introducing a previously pruned legacy ID, or adding `PRODUCT*` / `AISDLC001`–`003` exemptions to `pdac-v5-ratchet.json` so unformalized specifications bypass blocking `AISDLC004`/`AISDLC008` gates in `verify:all`.
2. **Path Traversal & Symlink Escape in `aisdlc migrate` and `aisdlc pdac recite` (`CWE-22`, `CWE-59`)**: Supplying `../` traversal in `[target]` arguments, crafting frontmatter `id` strings containing path separators during `<id.toLowerCase()>.md` case-safe renames, or planting symlinks/junctions inside `product/`, `specs/`, `security/`, or `privacy/` that point outside `repoRoot` (or to `.git/hooks/` / policy files) so mutating CLI runs overwrite or rename arbitrary files.

## 2. Attack Preconditions
- `pdac-v5-ratchet.json` is evaluated as an unconstrained allowlist without enforcing a frozen legacy ID ceiling and strict rule-code scope (`AISDLC004`, `AISDLC008` only).
- `aisdlc migrate` or `aisdlc pdac recite` resolves `[target]` paths, symlinks, or `<id.toLowerCase()>.md` renames without canonical `fs.realpathSync(repoRoot)` confinement.

## 3. Potential Impact
- Permanent governance bypass allowing unverified use cases and requirements to merge into `feat/v5-pdac-deterministic-validation` and `main`.
- Arbitrary file clobbering, rename, or git-hook/policy corruption outside the intended specification directories.

## 4. Upstream Cryptographic Traceability & Step 5 Migration Note
- **Upstream Citations (LF SHA-256)**:
  - `UC-083-PDAC-V03-CORE`: `sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0`
  - `BR-083-02-MONOTONIC-RATCHET-INVARIANT`: `sha256:cf1b2fc1e75d8b65a73e01522a75b48deba18c5e7d5a650f1215a28d03838ca0`
  - `ACT-THREAT-ROGUE-AGENT`: `sha256:08719a09f2b35237b171efd150b1cbd40c3764e0ba41b70c796db314154b47a0`
- **Step 5 Migration Note**: Kept isolated outside `product/` (`security/abuse-cases/abuse-083-03-ratchet-expansion-and-migrate-fs-escape.md`) and re-pinned via `aisdlc pdac recite` in Step 5 of `CHG-083`.
