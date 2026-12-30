---
id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
type: security-requirement
title: Workspace Path Confinement, ReDoS-Safe Boundary Glob Evaluation, and Fail-Closed Architecture Gate Integrity
status: draft
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.2
  - OWASP-ASVS-V5.5
  - OWASP-ASVS-V12.3
  - CWE-22-Path-Traversal
  - CWE-59-Improper-Link-Resolution
  - CWE-209-Information-Exposure-Through-Error-Message
  - CWE-400-Uncontrolled-Resource-Consumption
  - CWE-693-Protection-Mechanism-Failure
  - CWE-776-Improper-Restriction-of-Recursive-Entity-References
  - CWE-1321-Prototype-Pollution
  - CWE-1333-Inefficient-Regular-Expression-Complexity
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@arch-verification-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
verification:
  - scenario-ref: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
  - scenario-ref: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---

<!--
citations:
  - id: ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS
    digest: sha256:225e7a172d4a67c81be70e204c638fe944908beaa3d9ffe1884da1475f7b36d6
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:776ff6724a30f6c941fd8d945f2e9fc84871d5d3dcc75a9f8d039829f33cd107
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
-->

# SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY: Workspace Path Confinement, ReDoS-Safe Boundary Glob Evaluation, and Fail-Closed Architecture Gate Integrity

## 1. Technical Control Statement
All Gate 8 architecture schema validation (`aisdlc verify schemas`) and dedicated Gate 15 dynamic architecture verification coverage and `code-graph` component boundary fitness checks (`aisdlc verify architecture` and MCP tool `verify_architecture`, orchestrated inside `aisdlc verify all`) in `@aisdlc/core` and `@aisdlc/mcp` MUST enforce fail-closed confinement, strict breaking v7 schema completeness with zero legacy exemptions, bounded uncached evaluation, and anti-spoofing integrity:
1. **Workspace Path Confinement, Symlink Escape Defense, and MCP `verify_architecture` Input Confinement (`CWE-22`, `CWE-59`, `CWE-209`)**:
   - Every dynamically discovered architecture document under `architecture/`, `docs/architecture/`, and `specs/architecture/`, every `verification[].verified-by-tests` file path, and every resolved match for `CMP-*` `architecture-boundaries` (`source-paths`, `allowed-dependencies`, `forbidden-dependencies`) MUST be normalized and verified against canonical `repoRoot` (`isSafeWithinRoot` / `assertConfinedPath` + all-ancestor `fs.lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive-letter normalization).
   - Patterns or paths containing `..` traversal segments, leading `/` or Windows drive/UNC prefixes, null bytes (`\0`), `.git/` targets, or symbolic links / NTFS junctions resolving outside `repoRoot` MUST fail closed (`LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE -> AVC-FAILED`) before reading file contents or resolving imports.
   - MCP tool `verify_architecture` MUST execute strictly through `executeSecuredTool` with canonical `root` confinement (`assertConfinedPath`) and MUST sanitize all rejection/error payloads so zero raw untrusted caller paths are ever echoed back.
2. **ReDoS-Safe Linear Glob Matching, Uncached Fresh-Disk `code-graph`, and `MAX_INDEX_FILES` Truncation Fail-Closed (`CWE-1333`, `CWE-400`, `CWE-693`)**:
   - Glob patterns in `architecture-boundaries.source-paths`, `allowed-dependencies`, and `forbidden-dependencies` MUST enforce strict deterministic bounds: maximum pattern length (`<= 256` characters), maximum patterns per boundary array (`<= 64`), strict `**` globstar cap (rejecting repeated `**/**/**` or `> 2` `**` segments per pattern), rejection of brace expansion (`{...}`) and extglob/regex-backtracking constructs, and `<= 4` `*` wildcards per path segment so matching runs in deterministic linear time (`O(n * m)`) without catastrophic regex backtracking.
   - Gate 15 component boundary fitness evaluation MUST execute against an uncached fresh-disk `code-graph` built directly from confined workspace files (bypassing `.aisdlc/cache/code-graph.json` while excluding `.git`, `node_modules`, and symlinks outside `repoRoot`) rather than trusting persisted cache state or performing unbounded recursive filesystem walks.
   - Whenever fresh-disk `code-graph` indexing encounters or exceeds `CODE_GRAPH_LIMITS.MAX_INDEX_FILES` truncation, Gate 15 MUST fail closed (`AVC-FAILED`) so an oversized workspace cannot silently omit forbidden cross-component imports past the truncation boundary.
3. **Breaking v7 Non-Backward-Compatible Schema Controls — Zero Legacy Bypass (`SemVer 7.0.0`, `CWE-693`)**:
   - Gate 8 (`aisdlc verify schemas`) MUST enforce all 13 closed `schemas/architecture/` JSON Schemas (`additionalProperties: false`) with zero optional-field or legacy exemptions: missing or empty `verification[]` (`minItems: 1`) on ANY instantiated `minimal` or `full` architecture artifact, legacy `type: adr` (instead of canonical `type: architecture-decision-record`), or missing `architecture-boundaries` on any executable `CMP-*` (`implementation-type` in `service | dll | function`) MUST fail closed at Gate 8 (`AVC-FAILED`), preventing adversaries from omitting `verification[]` or `architecture-boundaries` to evade Gate 15. (When declared on a `composite` `CMP-*`, `architecture-boundaries` MUST still satisfy the closed schema and is enforced fail-closed by Gate 15.)
4. **Hardened Single-Parser YAML, Prototype-Pollution Defense, `B6-R2` Anchored Evidence Precision, and Linkage Anti-Spoofing (`CWE-776`, `CWE-1321`, `CWE-693`)**:
   - All 13 `minimal` and `full` arc42 artifact types MUST be parsed exclusively via the shared hardened YAML frontmatter parser (enforcing `<= 256 KiB` size limit, pre-lexing rejection of `&anchor`, `*alias`, `!tag`, and `<<:` merge keys, duplicate-key rejection, and rejection/stripping of `__proto__`, `constructor`, and `prototype` keys) so Gate 8 (`aisdlc verify schemas`) and Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`) evaluate the exact same validated frontmatter object.
   - Entries with `kind: non-executable` MUST validate both at schema and runtime levels that `rationale` contains non-whitespace printable content (`rationale.trim().length > 0`, rejecting empty, whitespace-only, or control-character-only strings) and MUST fail closed otherwise.
   - Executable `verification[].verified-by-tests` paths MUST resolve to existing, confined polyglot test or `.feature` files inside `repoRoot` (matching `isPolyglotTestArtifact` and excluding `architecture/`, `docs/architecture/`, `specs/architecture/`, and `specs/product/`) that actually reference the verification check ID or architecture artifact ID on token boundaries (`(?<![A-Za-z0-9_-])ID(?![A-Za-z0-9_-])`); missing files, non-test files, out-of-root paths, or unreferenced files fail closed with `AVC-FAILED`.
   - **`B6-R2` Anchored Evidence Anti-Spoofing**: `reports/verification-evidence.json` MUST enforce closed `evidenceTargetId` and `evidenceCitationRecord` contracts for canonical architecture target IDs (`ARCH-INTRO-*`, `CMP-*`, `ADR-*`, etc.). Anchored passing citations (`anchor: <check-id>`) MUST satisfy ONLY that exact `<check-id>` and MUST NEVER populate file-wide `passedTargetIds`, preventing single-check partial-pass masking of unverified sibling executable checks on the same architecture document.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS`, `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY @security @mitigation @automated @regression
Feature: Workspace Path Confinement, ReDoS-Safe Boundary Glob Evaluation, and Fail-Closed Architecture Gate Integrity
  As an AI-SDLC security engineer
  I want Gate 8 (verify schemas) and dedicated Gate 15 (verify architecture / MCP verify_architecture) to reject path escapes, unconfined MCP roots, catastrophic glob patterns, stale or truncated code-graph results, legacy-omission bypasses, malformed YAML, spoofed test links, and anchored partial-pass masking fail-closed
  So that untrusted arc42 artifacts or MCP inputs cannot read host files, leak paths, stall verification, or bypass architecture compliance gates

  @security @mitigation @invalid
  Scenario Outline: Path traversal, symlink escape, .git target, or unconfined MCP root fails closed without raw path echo
    Given a repository with a confined root containing an arc42 artifact or MCP request declaring unsafe path or glob "<unsafe_value>" in "<field>"
    When Gate 8 ("aisdlc verify schemas") or Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") executes
    Then the gate rejects the unsafe input fail-closed and transitions "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" to "AVC-FAILED"
    And no file outside the repository root or inside ".git/" is read and no raw untrusted caller path is echoed in diagnostics

    Examples:
      | field                                | unsafe_value                         |
      | verification[].verified-by-tests     | ../../etc/passwd                     |
      | verification[].verified-by-tests     | tests/symlink-outside.spec.ts        |
      | architecture-boundaries.source-paths | ../outside/**/*.ts                   |
      | architecture-boundaries.source-paths | .git/**                              |
      | architecture-boundaries.source-paths | /etc/hosts                           |
      | mcp.verify_architecture.root         | ../../outside-workspace              |

  @security @mitigation @invalid
  Scenario Outline: Pathological globs, poisoned code-graph cache, and MAX_INDEX_FILES truncation fail closed in bounded time
    Given a repository with a "CMP-*" artifact exercising boundary-engine hardening case "<hardening_case>"
    When Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") evaluates component boundaries via fresh-disk code-graph
    Then the boundary check enforces fresh-disk bounded linear evaluation and fails closed on unsafe globs, forbidden imports hidden from stale cache, or MAX_INDEX_FILES truncation
    And "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | hardening_case                                                         |
      | glob payload **/**/**/**/**/**/a*a*a*a*a*a*b.ts exceeding ** cap       |
      | glob payload packages/{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}/**/*.ts           |
      | glob payload src/a*b*c*d*e*f*g*h.ts exceeding per-segment * cap        |
      | stale .aisdlc/cache/code-graph.json omitting a real forbidden import   |
      | workspace file count exceeding CODE_GRAPH_LIMITS.MAX_INDEX_FILES       |

  @security @mitigation @invalid
  Scenario Outline: Legacy-exemption omissions, malformed YAML, prototype pollution, spoofed test links, and B6-R2 anchored partial-pass masking fail closed
    Given an instantiated arc42 artifact or evidence report exhibiting gate-bypass payload "<bypass_vector>"
    When Gate 8 ("aisdlc verify schemas") or Gate 15 ("aisdlc verify architecture" / MCP "verify_architecture", standalone or via "aisdlc verify all") executes
    Then the verifier rejects the bypass fail-closed with a non-zero exit code
    And "Object.prototype" remains unmodified and "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | bypass_vector                                                                      |
      | missing or empty verification[] on an instantiated minimal or full arc42 artifact  |
      | legacy type adr instead of canonical architecture-decision-record                  |
      | missing architecture-boundaries on an executable CMP (service, dll, or function)   |
      | duplicate verification YAML mapping keys                                           |
      | YAML anchor and alias expansion in frontmatter                                     |
      | __proto__ key inside architecture-boundaries                                       |
      | kind non-executable with whitespace-only rationale                                 |
      | verified-by-tests pointing to non-existent or non-test file or missing ID token    |
      | B6-R2 anchored passing citation for check-A attempting to satisfy sibling check-B  |
```
