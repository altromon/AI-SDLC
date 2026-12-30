---
id: ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS
type: abuse-case
title: Architecture Verification Path Escape, Glob ReDoS, and Gate Bypass
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-COMPLIANCE-SPOOFER
targets-use-case: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
stride-category: tampering
mitigated-by:
  - SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
asvs-controls:
  - V5.1 Input Validation
  - V5.2 Sanitization and Sandboxing
  - V5.5 Deserialization Prevention
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:fa3a9e26dd85b1234802d5a09e3501f35e338ae206b96f08b64c970bcfc8d484
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:323751c87ccc6118c4ba10b167354628661c550f813b42fcc63e5b7434879238
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:fb76665beb93fa95165ebfb6e8df6d8fd1886450942fcf46cf18ee6b079fac75
-->

# ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS: Architecture Verification Path Escape, Glob ReDoS, and Gate Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) submits crafted `minimal` or `full` arc42 Markdown artifacts under `architecture/`, `docs/architecture/`, or `specs/architecture/` to subvert `verify schemas`, `verify testing`, `verify traceability`, and the `code-graph` component boundary fitness gate:
1. **Workspace Path Traversal & Symlink Escape (`CWE-22`, `CWE-59`)**:
   - Declaring `verification[].verified-by-tests` paths or `CMP-*` `architecture-boundaries.source-paths` / `allowed-dependencies` / `forbidden-dependencies` globs containing `..` segments, absolute or Windows drive-prefixed paths, null bytes (`\0`), or targeting `.git/`.
   - Planting symbolic links or Windows NTFS junctions under `architecture/`, `docs/architecture/`, `specs/architecture/`, or test directories so dynamic architecture discovery, test-linkage verification, or boundary glob scanning reads files outside canonical `repoRoot`.
2. **Catastrophic Glob Backtracking (ReDoS) & Unbounded Scanning (`CWE-1333`, `CWE-400`)**:
   - Authoring pathological `source-paths`, `allowed-dependencies`, or `forbidden-dependencies` glob patterns with deeply nested wildcards, repeated `**/**/**` segments, massive brace expansions (`{a,b}{a,b}...`), or oversized pattern lists that trigger exponential backtracking when compiled to regular expressions or force unbounded filesystem/graph traversal across `node_modules` or `.git`, stalling local CLI runs and CI runners.
3. **Malformed YAML Gate Bypass, Prototype Pollution, and `non-executable` / Linkage Spoofing (`CWE-1321`, `CWE-693`, `CWE-776`)**:
   - Embedding YAML anchors/aliases (`&a`/`*a`), merge keys (`<<:`), duplicate keys (e.g., two `verification` or `architecture-boundaries` blocks), or prototype-polluting keys (`__proto__`, `constructor`, `prototype`) in any of the 13 arc42 artifact types so `verify schemas` and `verify testing`/`verify traceability` observe divergent parsed structures.
   - Evading executable architecture verification by marking `kind: non-executable` with an empty, whitespace-only, or control-character `rationale` (e.g., `"   \t\n"`), or declaring `verified-by-tests` paths pointing to non-existent/unlinked files so the gate falsely reports coverage.

## 2. Attack Preconditions
- Pull requests or AI-agent-authored architecture documents in `architecture/`, `docs/architecture/`, or `specs/architecture/` are validated by `aisdlc verify schemas`, `aisdlc verify testing`, or `aisdlc verify traceability`.
- Path resolution, glob matching, YAML frontmatter parsing, or `non-executable` rationale validation lacks canonical `repoRoot` confinement, linear-time bounded glob matching, shared hardened YAML parsing, or semantic non-whitespace validation.

## 3. Potential Impact
- Unauthorized reads of host files outside `repoRoot` or `.git/` metadata during local or CI verification.
- Denial of service against developer workstations and CI verification gates via catastrophic glob backtracking or unbounded filesystem walks.
- Silent false-green architecture compliance where unverified architectural decisions or forbidden component imports bypass `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
