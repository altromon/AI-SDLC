---
id: ABUSE-085-01-MIGRATE-V5-SYMLINK-TRAVERSAL-AND-BACKUP-CORRUPTION
type: abuse-case
title: Symlink Escape, Path Traversal, and Two-Step Atomic Rename Corruption in aisdlc migrate v5.0.0
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
stride-category: tampering
mitigated-by:
  - SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
asvs-controls:
  - V5.1 Input Validation
  - V12.1 File Upload and Storage Integrity
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
    digest: sha256:c932e46c54024d98b5200cc4dd4cdb391f984cf0185b95b8c209651da9031df8
  - id: LC-085-PDAC-V5-MIGRATION-LIFECYCLE
    digest: sha256:1639254e55bb6f228853a81042bee7e4935b480ee2f3c3a73b4effe70f761a93
-->

# ABUSE-085-01-MIGRATE-V5-SYMLINK-TRAVERSAL-AND-BACKUP-CORRUPTION: Symlink Escape, Path Traversal, and Two-Step Atomic Rename Corruption in aisdlc migrate v5.0.0

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-ROGUE-AGENT`) or maliciously crafted legacy repository exploits `aisdlc migrate` v5.0.0 backup creation (`TERM-085-V5-MIGRATION-BACKUP`) and two-step case-insensitive-safe lowercase filename renaming (`PRODUCT101`):
1. **Symlink / NTFS Junction Escape & `.git/` Clobbering (`CWE-22`, `CWE-59`)**: Planting a symbolic link or Windows NTFS junction inside `specs/` or in the backup destination pointing outside `repoRoot` or into `.git/` (e.g., `.git/hooks/`, `.git/config`), or supplying a `..`-traversal target path so backup copying, two-step renaming, or `v1alpha2` frontmatter rewriting modifies, renames, or exfiltrates files outside the authorized workspace.
2. **Two-Step Rename Collision & TOCTOU Race Corruption (`CWE-362`, `CWE-367`)**: Pre-creating a conflicting lowercase filename, a colliding temporary file (`Original.md.<tmp>`), or racing the intermediate rename window (`Original.md -> Original.md.<tmp> -> original.md`) on Windows NTFS / macOS APFS case-insensitive volumes so `aisdlc migrate` silently overwrites a distinct canonical specification, leaves an orphaned `.tmp` artifact, or leaves the workspace half-migrated.
3. **Fail-Open Backup Bypass (`CWE-755`)**: Triggering a partial or failed `TERM-085-V5-MIGRATION-BACKUP` snapshot (read-only target, disk full, or symlinked backup path) so `MigrationService` continues into destructive renames and `D2` field stripping without a valid recovery snapshot, violating `TR-FAIL-BACKUP` (`LEGACY-V4 -> MIGRATION-FAILED`).

## 2. Attack Preconditions
- `aisdlc migrate` v5.0.0 executes on a repository containing untrusted symlinks/junctions, case-colliding spec filenames, or crafted backup/target paths.
- Migration file operations skip `lstat` / canonical `realpathSync` confinement checks against `repoRoot` and `.git/`, use predictable temporary filenames without exclusive collision checks, or fail to abort before mutation when backup creation fails.

## 3. Potential Impact
- Arbitrary file overwrite, rename, or `.git/` tampering outside `specs/` and `repoRoot`.
- Silent data loss or corruption of canonical specifications during case-only filename renames on Windows/macOS.
- Irrecoverable workspace corruption if destructive migration steps proceed after a failed or escaped backup snapshot.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`, `BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT`, `LC-085-PDAC-V5-MIGRATION-LIFECYCLE`.
