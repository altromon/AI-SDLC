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
    digest: sha256:23169051dc3d4f99e13069fc8fcc2d0c1eafb937ea759d2864a83e1c8350e51e
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:fa3a9e26dd85b1234802d5a09e3501f35e338ae206b96f08b64c970bcfc8d484
  - id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
    digest: sha256:323751c87ccc6118c4ba10b167354628661c550f813b42fcc63e5b7434879238
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:fb76665beb93fa95165ebfb6e8df6d8fd1886450942fcf46cf18ee6b079fac75
-->

# SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY: Workspace Path Confinement, ReDoS-Safe Boundary Glob Evaluation, and Fail-Closed Architecture Gate Integrity

## 1. Technical Control Statement
All architecture schema validation (`verify schemas`), dynamic architecture verification coverage checks (`verify testing`, `verify traceability`), and `code-graph` component boundary fitness checks in `@aisdlc/core` MUST enforce fail-closed confinement, bounded evaluation, and anti-spoofing integrity:
1. **Workspace Path Confinement & Symlink Escape Defense (`CWE-22`, `CWE-59`)**:
   - Every dynamically discovered architecture document under `architecture/`, `docs/architecture/`, and `specs/architecture/`, every `verification[].verified-by-tests` file path, and every resolved match for `CMP-*` `architecture-boundaries` (`source-paths`, `allowed-dependencies`, `forbidden-dependencies`) MUST be normalized and verified against canonical `repoRoot` (`isSafeWithinRoot` + all-ancestor `fs.lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive-letter normalization).
   - Patterns or paths containing `..` traversal segments, leading `/` or Windows drive/UNC prefixes, null bytes (`\0`), `.git/` targets, or symbolic links / NTFS junctions resolving outside `repoRoot` MUST fail closed (`LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE -> AVC-FAILED`) before reading file contents or resolving imports.
2. **ReDoS-Safe Glob Compilation & Bounded Code-Graph Scanning (`CWE-1333`, `CWE-400`)**:
   - Glob patterns in `architecture-boundaries.source-paths`, `allowed-dependencies`, and `forbidden-dependencies` MUST enforce strict deterministic bounds: maximum pattern length (`<= 256` characters), maximum patterns per boundary array (`<= 64`), rejection of brace expansion (`{...}`) and extglob/regex-backtracking constructs, and collapse/rejection of pathological repeated wildcard sequences (e.g., `**/**/**` or `> 4` `*` wildcards per path segment) so matching runs in deterministic linear time (`O(n * m)`) without catastrophic regex backtracking.
   - Component boundary evaluation MUST operate strictly over the confined, already-bounded `code-graph` indexed workspace files (excluding `.git`, `node_modules`, and symlinks outside `repoRoot`) rather than performing unbounded recursive filesystem walks.
3. **Hardened Single-Parser YAML, Prototype-Pollution Defense, and Anti-Spoofing Gate Controls (`CWE-776`, `CWE-1321`, `CWE-693`)**:
   - All 13 `minimal` and `full` arc42 artifact types MUST be parsed exclusively via the shared hardened YAML frontmatter parser (enforcing `<= 256 KiB` size limit, pre-lexing rejection of `&anchor`, `*alias`, `!tag`, and `<<:` merge keys, duplicate-key rejection, and rejection/stripping of `__proto__`, `constructor`, and `prototype` keys) so `verify schemas`, `verify testing`, and `verify traceability` evaluate the exact same validated frontmatter object.
   - Entries with `kind: non-executable` MUST validate both at schema and runtime levels that `rationale` contains non-whitespace printable content (`rationale.trim().length > 0`, rejecting empty, whitespace-only, or control-character-only strings) and MUST fail closed otherwise.
   - Executable `verification[].verified-by-tests` paths MUST resolve to existing, confined polyglot test or `.feature` files inside `repoRoot` (matching `isPolyglotTestArtifact` and excluding `architecture/`, `docs/architecture/`, `specs/architecture/`, and `specs/product/`) that actually reference the verification check ID or architecture artifact ID on token boundaries (`(?<![A-Za-z0-9_-])ID(?![A-Za-z0-9_-])`); missing files, non-test files, out-of-root paths, or unreferenced files fail closed with `AVC-FAILED`.

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-098-01-ARCH-VERIFICATION-PATH-ESCAPE-REDOS-AND-GATE-BYPASS`, `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY @security @mitigation @automated @regression
Feature: Workspace Path Confinement, ReDoS-Safe Boundary Glob Evaluation, and Fail-Closed Architecture Gate Integrity
  As an AI-SDLC security engineer
  I want architecture verification coverage and code-graph component boundary checks to reject path escapes, catastrophic glob patterns, malformed YAML, and spoofed rationales fail-closed
  So that untrusted arc42 artifacts cannot read host files, stall verification, or bypass architecture compliance gates

  @security @mitigation @invalid
  Scenario Outline: Path traversal, symlink escape, or .git target in verified-by-tests or architecture-boundaries fails closed
    Given a repository with a confined root containing an arc42 artifact declaring unsafe path or glob "<unsafe_value>" in "<field>"
    When "aisdlc verify schemas", "aisdlc verify testing", or "aisdlc verify traceability" executes
    Then the gate rejects the unsafe path fail-closed and transitions "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" to "AVC-FAILED"
    And no file outside the repository root or inside ".git/" is read

    Examples:
      | field                                | unsafe_value                         |
      | verification[].verified-by-tests     | ../../etc/passwd                     |
      | verification[].verified-by-tests     | tests/symlink-outside.spec.ts        |
      | architecture-boundaries.source-paths | ../outside/**/*.ts                   |
      | architecture-boundaries.source-paths | .git/**                              |
      | architecture-boundaries.source-paths | /etc/hosts                           |

  @security @mitigation @invalid
  Scenario Outline: Pathological or oversized architecture-boundaries glob patterns are rejected in bounded time
    Given a "CMP-*" artifact declaring pathological glob "<glob_payload>" in "architecture-boundaries.source-paths"
    When the code-graph boundary fitness gate evaluates the component boundaries
    Then the unsafe pattern is rejected fail-closed in bounded linear time without catastrophic backtracking
    And "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | glob_payload                                      |
      | **/**/**/**/**/**/a*a*a*a*a*a*b.ts                |
      | packages/{a,b}{a,b}{a,b}{a,b}{a,b}{a,b}/**/*.ts   |
      | src/a*b*c*d*e*f*g*h.ts                            |

  @security @mitigation @invalid
  Scenario Outline: Malformed YAML, prototype-polluting keys, and whitespace-only non-executable rationale fail closed
    Given an instantiated arc42 artifact exhibiting gate-bypass payload "<bypass_vector>"
    When "aisdlc verify schemas", "aisdlc verify testing", or "aisdlc verify traceability" executes
    Then the verifier rejects the artifact fail-closed with a non-zero exit code
    And "Object.prototype" remains unmodified and "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE" transitions to "AVC-FAILED"

    Examples:
      | bypass_vector                                           |
      | duplicate verification YAML mapping keys                |
      | YAML anchor and alias expansion in frontmatter          |
      | __proto__ key inside architecture-boundaries            |
      | kind non-executable with whitespace-only rationale      |
      | verified-by-tests pointing to non-existent test file    |
```
