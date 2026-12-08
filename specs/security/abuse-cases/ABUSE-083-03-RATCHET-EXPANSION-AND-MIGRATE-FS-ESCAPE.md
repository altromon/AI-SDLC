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
    digest: sha256:64a99598f8919a0842d59e9ef43d0d9bc00282eb3c2efb7bc8de377891c7fc24
  - id: BR-083-02-MONOTONIC-RATCHET-INVARIANT
    digest: sha256:044d83c22d3d38c3f8ace394d1583639902a06e1f7b043996828f5ca27893935
  - id: ACT-THREAT-ROGUE-AGENT
    digest: sha256:08719a09f2b35237b171efd150b1cbd40c3764e0ba41b70c796db314154b47a0
-->

# ABUSE-083-03-RATCHET-EXPANSION-AND-MIGRATE-FS-ESCAPE: Unauthorized v5 Ratchet Expansion and Path Traversal Escape in Migrate or Recite

## 1. Attack Vector and Exploitation Mechanics
A rogue agent (`ACT-THREAT-ROGUE-AGENT`) or crafted repository input exploits transitional governance exemptions or mutating CLI file operations:
1. **Privilege Elevation via `pdac-v5-ratchet.json` Tampering (`CWE-284`, `CWE-863`)**: Appending newly authored IDs (`UC-083-*`, `FR-083-*`, `SEC-REQ-083-*`, or future `CHG-*` artifacts), re-introducing a previously pruned legacy ID ($E_{\text{curr}} \not\subseteq E_{\text{base}}$), adding `PRODUCT*` / `AISDLC001`–`003` exemptions, or editing `pdac-v5-ratchet.json` outside Gate 10 `PROTECTED_BYPASS_PATTERNS` scrutiny so unformalized specifications bypass `verify:all`.
2. **Ancestor Symlink/Junction Escape & `.git/` Clobbering in `aisdlc migrate` / `aisdlc pdac recite` (`CWE-22`, `CWE-59`)**: Supplying `../` traversal in `[target]` arguments, crafting frontmatter `id` strings containing path separators during `<id.toLowerCase()>.md` renames, or planting directory symlinks / Windows NTFS junctions in ancestor directories (before creating/renaming non-existent leaf files) pointing outside `repoRoot` or into `.git/` (`.git/hooks/`, `.git/config`) to overwrite or rename critical files.

## 2. Attack Preconditions
- `pdac-v5-ratchet.json` lacks an immutable compiled `ReadonlySet<string>` legacy ceiling, Git-base monotonic subset enforcement ($E_{\text{curr}} \subseteq E_{\text{base}}$), or Gate 10 `progressive-friction.ts` anti-bypass protection.
- `aisdlc migrate` or `aisdlc pdac recite` fails to `realpathSync`-validate every existing ancestor directory or omits an explicit `.git/` post-resolution denylist.

## 3. Potential Impact
- Permanent governance bypass allowing unverified use cases and requirements to merge into `feat/v5-pdac-deterministic-validation` and `main`.
- Arbitrary file clobbering, rename, or `.git/hooks/` corruption via ancestor symlinks/NTFS junctions or in-repo `.git/` paths.

## 4. Upstream Cryptographic Traceability & Step 5 Migration Note
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-083-PDAC-V03-CORE`, `BR-083-02-MONOTONIC-RATCHET-INVARIANT`, `ACT-THREAT-ROGUE-AGENT`.
- **Step 5 Migration Note**: Kept isolated outside `product/` (`security/abuse-cases/abuse-083-03-ratchet-expansion-and-migrate-fs-escape.md`) and re-pinned via `aisdlc pdac recite` in Step 5 of `CHG-083`.
