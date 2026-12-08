---
id: ABUSE-084-01-GHERKIN-INJECTION-PATH-ESCAPE-AND-REDOS
type: abuse-case
title: Gherkin Structural Injection, Compiler Path Escape, and Polyglot Step Regex ReDoS
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-COMPLIANCE-SPOOFER
targets-use-case: UC-084-GHERKIN-SB-LC-COMPILER
stride-category: tampering
mitigated-by:
  - SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
asvs-controls:
  - V5.1 Input Validation
  - V5.2 Sanitization and Sandboxing
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
  - id: BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
    digest: sha256:c112270d9fa246bdf723ac504f7e4c3f3ff3ffecea35e383d0294e005119ebe2
  - id: ACT-THREAT-COMPLIANCE-SPOOFER
    digest: sha256:6932b3170506f9642392f860ad4f5036f85df94ec73102be7f75710a7d6102ae
-->

# ABUSE-084-01-GHERKIN-INJECTION-PATH-ESCAPE-AND-REDOS: Gherkin Structural Injection, Compiler Path Escape, and Polyglot Step Regex ReDoS

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) crafts malicious `SB-*` (`structured-behaviour`), `LC-*` (`domain-lifecycle`), or polyglot step definition files processed by `aisdlc gherkin extract`, `gherkin-scaffold.ts`, `gherkin-auto-scaffold.ts`, and `aisdlc verify gherkin` (`AISDLC005`):
1. **Gherkin Structural, Tag, and Table Injection (`CWE-74`, `CWE-94`)**: Injecting raw newline sequences (`\r`, `\n`), unescaped pipe (`|`) or backslash (`\`) characters, or synthetic `# language:` / `@tag` / `Scenario:` directives inside `SB-*` `given[]`/`when`/`then[]` clauses or `LC-*` state/trigger strings so the compiler emits forged `@security`/`@LC-*` tags, extra unchecked scenarios, or corrupted `Examples` tables.
2. **Compiler & Scaffold Path Traversal / Symlink Clobber (`CWE-22`, `CWE-59`)**: Supplying crafted artifact IDs, output paths, or symlinked directories under `tests/features/` or `tests/steps/` containing `..`, absolute paths, or drive prefixes so `gherkin.ts`, `gherkin-scaffold.ts`, or `gherkin-auto-scaffold.ts` overwrites sensitive repository files (e.g., `.git/`, `package.json`, `quality-policy.yaml`) or escapes `repoRoot`.
3. **Catastrophic Backtracking (ReDoS) in Polyglot Step Regex Matching (`CWE-1333`)**: Submitting step definition files across TypeScript, Python, Go, Rust, or C# containing nested-quantifier regular expressions (e.g., `(a+)+$`) or oversized step strings that cause exponential regex backtracking during `aisdlc verify gherkin` (`AISDLC005`), stalling local developer runs and CI runners.

## 2. Attack Preconditions
- Untrusted or agent-authored `SB-*`/`LC-*` Markdown specifications or polyglot step definition files are scanned by `aisdlc gherkin extract` or `aisdlc verify gherkin`.
- The compiler interpolates raw frontmatter fields directly into `.feature` lines without single-line/table escaping, writes output paths without canonical `repoRoot` + target directory containment and symlink checks, or evaluates arbitrary user-supplied step regexes without complexity/length bounds.

## 3. Potential Impact
- Forged Gherkin tags or scenarios misrepresent security and lifecycle coverage while passing `verify:gherkin`.
- Arbitrary file overwrite outside `tests/features/` and `tests/steps/` compromises repository policies or Git metadata.
- Denial of service against CI verification pipelines via ReDoS in `AISDLC005` polyglot step resolution.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-084-GHERKIN-SB-LC-COMPILER`, `BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT`, `ACT-THREAT-COMPLIANCE-SPOOFER`.
