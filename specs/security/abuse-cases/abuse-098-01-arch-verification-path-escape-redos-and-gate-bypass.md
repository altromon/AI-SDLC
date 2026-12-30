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
    digest: sha256:d73577b136fc2c15202553f00c3e7205759eaf3f4412d0e11c23cafc88850291
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:bc100b320f82bb2cc042d543e50246589b8be7f4718ff663da1b11dd7a1d2ba0
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:2a25854e19ca202d569b9f9b993caf371c3984fb584a2b924d7b693e11c5b92c
-->

# ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS: Architecture Verification Path Escape, Glob ReDoS, and Gate Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) submits crafted `minimal` or `full` arc42 Markdown artifacts under `docs/architecture/` or `specs/architecture/` to subvert `verify schemas`, `verify testing`, `verify traceability`, and the `code-graph` component boundary fitness gate:
1. **Workspace Path Traversal & Symlink Escape (`CWE-22`, `CWE-59`)**:
   - Declaring `verification[].verified-by-tests` paths or `CMP-*` `architecture-boundaries.source-paths` / `allowed-dependencies` / `forbidden-dependencies` globs containing `..` segments, absolute or Windows drive-prefixed paths, null bytes (`\0`), or targeting `.git/`.
   - Planting symbolic links or Windows NTFS junctions under `docs/architecture/`, `specs/architecture/`, or test directories so dynamic architecture discovery, test-linkage verification, or boundary glob scanning reads files outside canonical `repoRoot`.
2. **Catastrophic Glob Backtracking (ReDoS) & Unbounded Scanning (`CWE-1333`, `CWE-400`)**:
   - Authoring pathological `source-paths`, `allowed-dependencies`, or `forbidden-dependencies` glob patterns with deeply nested wildcards, repeated `**/**/**` segments, massive brace expansions (`{a,b}{a,b}...`), or oversized pattern lists that trigger exponential backtracking when compiled to regular expressions or force unbounded filesystem/graph traversal across `node_modules` or `.git`, stalling local CLI runs and CI runners.
3. **Malformed YAML Gate Bypass, Prototype Pollution, and `non-executable` / Linkage Spoofing (`CWE-1321`, `CWE-693`, `CWE-776`)**:
   - Embedding YAML anchors/aliases (`&a`/`*a`), merge keys (`<<:`), duplicate keys (e.g., two `verification` or `architecture-boundaries` blocks), or prototype-polluting keys (`__proto__`, `constructor`, `prototype`) in any of the 13 arc42 artifact types so `verify schemas` and `verify testing`/`verify traceability` observe divergent parsed structures.
   - Evading executable architecture verification by marking `kind: non-executable` with an empty, whitespace-only, or control-character `rationale` (e.g., `"   \t\n"`), or declaring `verified-by-tests` paths pointing to non-existent/unlinked files so the gate falsely reports coverage.

## 2. Attack Preconditions
- Pull requests or AI-agent-authored architecture documents in `docs/architecture/` or `specs/architecture/` are validated by `aisdlc verify schemas`, `aisdlc verify testing`, or `aisdlc verify traceability`.
- Path resolution, glob matching, YAML frontmatter parsing, or `non-executable` rationale validation lacks canonical `repoRoot` confinement, linear-time bounded glob matching, shared hardened YAML parsing, or semantic non-whitespace validation.

## 3. Potential Impact
- Unauthorized reads of host files outside `repoRoot` or `.git/` metadata during local or CI verification.
- Denial of service against developer workstations and CI verification gates via catastrophic glob backtracking or unbounded filesystem walks.
- Silent false-green architecture compliance where unverified architectural decisions or forbidden component imports bypass `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
