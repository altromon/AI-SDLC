---
id: SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
type: security-requirement
title: Safe SB/LC Gherkin Escaping, Output Path Confinement, and ReDoS-Safe Polyglot Step Matching
status: active
version: 0.1.0
schema-version: '1.0'
security-domain: input-validation
mitigates-abuse-case:
  - ABUSE-084-01-GHERKIN-INJECTION-PATH-ESCAPE-AND-REDOS
compliance-references:
  - OWASP-ASVS-V5.1
  - OWASP-ASVS-V5.2
  - OWASP-ASVS-V12.3
  - CWE-74-Injection
  - CWE-22-Path-Traversal
  - CWE-59-Improper-Link-Resolution
  - CWE-1333-Inefficient-Regular-Expression-Complexity
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING'
  - '@security'
  - '@mitigation'
  - '@automated'
  - '@regression'
  - '@gherkin-compiler-hardening'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-084-GHERKIN-SB-LC-COMPILER
verification:
  - scenario-ref: SB-084-COMPILE-AND-VERIFY-EVIDENCE
  - scenario-ref: SB-084-FAIL-1-SNEAK-PATH-AND-COMPILE-ERROR
  - scenario-ref: SB-084-FAIL-2-UNDEFINED-STEP-AISDLC005
uses-terms:
  - TERM-084-SNEAK-PATH
---

<!--
citations:
  - id: ABUSE-084-01-GHERKIN-INJECTION-PATH-ESCAPE-AND-REDOS
    digest: sha256:1d241b1d4b373dc47ec81652c7d6b351ca9a06bf1bbb677a646e501400bb576e
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:1bef183a274d522ab3833b9a721480cda1eeeebf2560841c00df73997c477b21
  - id: FR-084-01-SB-LC-GHERKIN-COMPILER
    digest: sha256:d8fc9b011c758dc2debb065742a2abf7d66e787403df190b661f53a68485002b
  - id: FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
    digest: sha256:5ed5adf9bb1f6645d053fe2e74c1adaa64f54966df72592511479e258e709dab
-->

# SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING: Safe SB/LC Gherkin Escaping, Output Path Confinement, and ReDoS-Safe Polyglot Step Matching

## 1. Technical Control Statement
All SB/LC Gherkin compilation, polyglot step scaffolding, and `AISDLC005` step verification in `@aisdlc/core` (`gherkin.ts`, `gherkin-scaffold.ts`, `gherkin-auto-scaffold.ts`, `polyglot-registry.ts`) MUST enforce fail-closed input, path, and regex hardening:
1. **Strict Gherkin Structural & Table Escaping (`CWE-74`, `CWE-94`)**: Every interpolated `SB-*` clause (`given[]`, `when`, `then[]`), `LC-*` state/trigger cell, feature title, and tag MUST strip or reject raw line breaks (`\r`, `\n`) and Unicode line separators (`\u2028`, `\u2029`, `\u0085`), escape Gherkin `Examples` table delimiters (`\` -> `\\`, `|` -> `\|`) with escape-aware table cell parsing in `bdd-runner.ts`, and validate emitted tags against `^@[A-Za-z0-9_-]+$` so no input can inject synthetic `# language:`, `@tag`, or `Scenario:` directives.
2. **Canonical Output & Scaffold Path Confinement & No Fail-Open Catch (`CWE-22`, `CWE-59`)**: Before creating or writing any compiled `.feature` file or polyglot step scaffold, the compiler and scaffolder MUST normalize the target path, reject `..` segments, absolute/drive-prefixed IDs, `.git/` targets, and any symlink in the target path or its ancestor directories via `lstat`, ensuring all writes remain strictly confined within the authorized `tests/features/` or `tests/steps/` directory under `repoRoot`. Blanket fail-open `catch {}` blocks in `extractGherkinFeatures` and `checkGherkinInSync` MUST be removed/narrowed so confinement (`ERR_PATH_TRAVERSAL_DETECTED`, `ERR_SYMLINK_FORBIDDEN`), invalid tags, and malformed `SB-*`/`LC-*` errors ALWAYS record blocking compiler errors and return `success: false` / `inSync: false` (exit `1`).
3. **ReDoS-Safe Linear Parenthesis-Stack Scanner (`CWE-1333`)**: `aisdlc verify gherkin` (`AISDLC005`) across all 5 polyglot languages (`typescript`, `python`, `go`, `rust`, `csharp`) MUST enforce strict bounds on step pattern length ($\le 512$ chars) and step text length ($\le 2048$ chars) and validate every step regex with a **linear single-pass parenthesis-stack scanner** (zero new deps) that fail-closed rejects:
   - (a) any group `(...)` containing any quantifier (`+`, `*`, `{m,n}`) that is itself followed by any quantifier (`+`, `*`, `?`, `{m,n}`) at any nesting depth (e.g. `((a)+)+`, `(a+){2,}`),
   - (b) any unbounded or large `{m,n}` quantifier (`n > 32` or omitted upper bound on a group),
   - (c) any backreference (`\1`–`\9`, `\k<`), lookaround (`(?=`, `(?!`, `(?<=`, `(?<!`), or `> 2` adjacent overlapping unbounded quantifiers (`.*`, `.+`, `\s+`, `[...]+`),
   - (d) any rejected pattern MUST emit an explicit blocking `AISDLC005` error (never silently skipped).

## 2. Upstream Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `ABUSE-084-01-GHERKIN-INJECTION-PATH-ESCAPE-AND-REDOS`, `UC-084-GHERKIN-SB-LC-COMPILER`, `FR-084-01-SB-LC-GHERKIN-COMPILER`, `FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION`.

## 3. Mitigation Criteria in Gherkin Format

```gherkin
@SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING @security @mitigation @automated @regression
Feature: Safe SB/LC Gherkin Escaping, Output Path Confinement, and ReDoS-Safe Polyglot Step Matching
  As a security engineer governing AI-SDLC
  I want the SB/LC Gherkin compiler, polyglot scaffolder, and AISDLC005 step verifier to neutralize Gherkin injection, block path/symlink escapes, and reject ReDoS regexes
  So that untrusted specifications and step definitions cannot corrupt compiled features, overwrite repository files, or stall CI

  @security @mitigation @invalid
  Scenario: Gherkin newline and pipe injection in SB or LC fields is neutralized or rejected fail-closed
    Given an "SB-*" or "LC-*" artifact containing a newline-injected "Scenario:" directive or unescaped "|" delimiter in a trigger
    When "aisdlc gherkin extract" compiles the artifact
    Then no injected "Scenario:" or forged "@tag" directive is emitted into the compiled ".feature" file
    And any table cell delimiter is deterministically escaped or compilation fails closed with exit status "1"

  @security @mitigation @invalid
  Scenario: Path traversal or symlink escape in feature output or polyglot scaffold target fails closed
    Given a feature output target or scaffold path containing ".." or a symlink pointing outside "repoRoot"
    When "aisdlc gherkin extract" or polyglot scaffolding attempts to write the file
    Then execution fails closed with exit status "1"
    And zero files outside the confined output directory are created or modified

  @security @mitigation @invalid
  Scenario: Pathological nested-quantifier regex in polyglot step definitions is rejected without backtracking stall
    Given a polyglot step file containing a catastrophic-backtracking regex pattern such as "(a+)+$"
    When "aisdlc verify gherkin" evaluates "AISDLC005" step bindings
    Then the unsafe regex is rejected deterministically in bounded time without hanging
    And the gate fails closed with exit status "1"
```
