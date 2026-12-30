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
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:776ff6724a30f6c941fd8d945f2e9fc84871d5d3dcc75a9f8d039829f33cd107
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
-->

# ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS: Architecture Verification Path Escape, Glob ReDoS, and Gate Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) submits crafted `minimal` or `full` arc42 Markdown artifacts under `architecture/`, `docs/architecture/`, or `specs/architecture/`, or supplies untrusted parameters to MCP tool `verify_architecture`, to subvert Gate 8 (`aisdlc verify schemas`) and dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, orchestrated inside `aisdlc verify all`):
1. **Workspace Path Traversal, Symlink Escape, and MCP `verify_architecture` Root Escape (`CWE-22`, `CWE-59`, `CWE-209`)**:
   - Declaring `verification[].verified-by-tests` paths or `CMP-*` `architecture-boundaries.source-paths` / `allowed-dependencies` / `forbidden-dependencies` globs containing `..` segments, absolute or Windows drive/UNC-prefixed paths, null bytes (`\0`), or targeting `.git/`.
   - Planting symbolic links or Windows NTFS junctions under `architecture/`, `docs/architecture/`, `specs/architecture/`, or test directories so dynamic architecture discovery, test-linkage verification, or boundary glob scanning reads files outside canonical `repoRoot`.
   - Invoking MCP tool `verify_architecture` with an unconfined `root` path outside the server workspace (or triggering diagnostics that echo raw untrusted host paths) to probe external directories or leak filesystem layout.
2. **Catastrophic Glob Backtracking (ReDoS), Code-Graph Cache Poisoning, and `MAX_INDEX_FILES` Truncation Blind-Spotting (`CWE-1333`, `CWE-400`, `CWE-693`)**:
   - Authoring pathological `source-paths`, `allowed-dependencies`, or `forbidden-dependencies` glob patterns with deeply nested wildcards, repeated `**/**/**` segments, massive brace expansions (`{a,b}{a,b}...`), or oversized pattern lists that trigger exponential backtracking when compiled to regular expressions or force unbounded filesystem traversal across `node_modules` or `.git`, stalling local CLI runs and CI runners.
   - Tampering with `.aisdlc/cache/code-graph.json` to omit forbidden import edges or flooding the workspace beyond `CODE_GRAPH_LIMITS.MAX_INDEX_FILES` so Gate 15 evaluates component boundaries on a stale or truncated graph and silently misses forbidden cross-component dependencies.
3. **Breaking v7 Legacy-Exemption Evasion, Malformed YAML, Prototype Pollution, Anchored Evidence Partial-Pass Masking, and Linkage Spoofing (`CWE-1321`, `CWE-693`, `CWE-776`)**:
   - Attempting to evade Gate 15 altogether by omitting `verification[]` (or supplying empty `verification: []`) on any instantiated `minimal` or `full` arc42 artifact, using legacy `type: adr` instead of canonical `type: architecture-decision-record`, or omitting `architecture-boundaries` on an executable `CMP-*` (`implementation-type` in `service | dll | function`) under the expectation of backward-compatible exemptions.
   - Embedding YAML anchors/aliases (`&a`/`*a`), YAML tags (`!tag`), merge keys (`<<:`), duplicate keys (e.g., two `verification` or `architecture-boundaries` blocks), or prototype-polluting keys (`__proto__`, `constructor`, `prototype`) in any of the 13 arc42 artifact types so Gate 8 (`aisdlc verify schemas`) and Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`) observe divergent parsed structures.
   - Exploiting partial-pass masking (`B6-R2`) in `reports/verification-evidence.json` by recording a single passing anchored citation (`anchor: <check-A>`) on an architecture artifact so file-wide `passedTargetIds` falsely satisfies unverified sibling executable checks (`<check-B>`), or injecting non-canonical target IDs / unmodeled properties outside closed `evidenceTargetId` / `evidenceCitationRecord`.
   - Evading executable architecture verification by marking `kind: non-executable` with an empty, whitespace-only, or control-character `rationale` (e.g., `"   \t\n"`), or declaring `verified-by-tests` paths pointing to non-existent files, non-test files (including `architecture/` or `specs/` documents), or test files that lack a token-boundary reference to the verification check ID or architecture artifact ID.

## 2. Attack Preconditions
- Pull requests or AI-agent-authored architecture documents in `architecture/`, `docs/architecture/`, or `specs/architecture/` are validated by Gate 8 (`aisdlc verify schemas`) or dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, standalone or orchestrated inside `aisdlc verify all`).
- Path resolution, MCP `root` confinement, glob matching, fresh-disk `code-graph` indexing, YAML frontmatter parsing, strict v7 closed schema validation, anchored evidence evaluation, or `non-executable` rationale validation lacks fail-closed enforcement.

## 3. Potential Impact
- Unauthorized reads of host files outside `repoRoot` or `.git/` metadata, or disclosure of raw untrusted host paths through MCP `verify_architecture` diagnostics during local or CI verification.
- Denial of service against developer workstations and CI verification gates via catastrophic glob backtracking or unbounded filesystem walks.
- Silent false-green architecture compliance where omitted `verification[]` / `architecture-boundaries`, legacy `type: adr`, stale/truncated code-graph data, single-check anchored partial-pass masking, or spoofed test links bypass `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
