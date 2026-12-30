---
id: ABUSE-099-01-TEST-QUALITY-PATH-ESCAPE-DOS-AND-EVASION
type: abuse-case
title: Test Quality Verifier Path Escape, Resource Exhaustion, and Test-Theater Evasion
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-COMPLIANCE-SPOOFER
targets-use-case: UC-099-AST-ANTI-VACUOUS-TEST-GATE
stride-category: tampering
mitigated-by:
  - SEC-REQ-099-01-SAFE-TEST-QUALITY-CONFINEMENT-AND-EVASION-RESISTANCE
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
  - id: UC-099-AST-ANTI-VACUOUS-TEST-GATE
    digest: sha256:63aee756a5ad3fb00d2bfd2fa60a9844b10ee4c7738918dfbc1f7a0d118679f9
  - id: LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE
    digest: sha256:dddf82e4d7325669795215f23b8c1cb8016647dbf575021ad732bfbffc31e792
  - id: FR-099-AST-ANTI-VACUOUS-TEST-GATE-001
    digest: sha256:992f42eb363a123a1b9cf9462ef941dba0ed2040676092489fdbc266005b6119
-->

# ABUSE-099-01-TEST-QUALITY-PATH-ESCAPE-DOS-AND-EVASION: Test Quality Verifier Path Escape, Resource Exhaustion, and Test-Theater Evasion

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) submits crafted test files across the 6 supported language ecosystems (TypeScript/JavaScript, Python, Go, Rust, C#, Java) or supplies untrusted parameters to MCP tool `verify_test_quality` to subvert dedicated Gate 16 (`aisdlc verify test-quality` / MCP `verify_test_quality`, orchestrated inside `aisdlc verify all`, `aisdlc check`, and MCP `verify({ profile: "full" })`):
1. **Workspace Path Confinement & Symlink Escape (`CWE-22`, `CWE-59`)**:
   - Planting symbolic links or Windows NTFS junctions in test directories (or intermediate ancestor directories) pointing outside canonical `repoRoot` or into `.git/`, or exploiting Windows drive-letter case differences so test file discovery reads host files outside workspace boundaries.
   - Invoking MCP tool `verify_test_quality` with an external or `..`-traversal `root` parameter (even when `allowExternalRoots` is unset) to probe or scan directories outside the confined workspace.
2. **Resource Exhaustion / ReDoS / Code Execution (`CWE-400`, `CWE-1333`, `CWE-94`)**:
   - Submitting oversized (`> 2 MiB`) or adversarially structured test files across any of the 6 supported ecosystems (e.g., deeply nested comments, unterminated or pathological strings, repeated assertion-like tokens) to trigger catastrophic regex backtracking (ReDoS) or unbounded memory/CPU consumption and stall local CLI or CI runs.
   - Embedding executable top-level payloads in untrusted test files hoping Gate 16 dynamically evaluates, executes, or imports them (`eval`, `new Function`, dynamic `import()`, or subprocess execution) during verification.
3. **Gate Bypass / Test-Theater Evasion (`CWE-693`)**:
   - Disguising vacuous tests via inline bypass patterns: local immutable-literal indirection (`const ok = true; expect(ok).toBe(true)`), self-comparisons (`expect(x).toBe(x)`), empty or comment-only `catch {}` blocks silently swallowing failures, or hiding `expect(true).toBe(true)` after a dummy statement.
   - Relying on composite orchestration gaps so vacuous tests pass when running `aisdlc verify all`, `aisdlc check`, or MCP `verify({ profile: "full" })` (`composite-gates.ts`) even if standalone Gate 16 would fail.

## 2. Attack Preconditions
- Untrusted or AI-agent-authored test files in a repository or untrusted MCP `verify_test_quality` inputs are evaluated by Gate 16 standalone or via composite runners (`aisdlc verify all`, `aisdlc check`, MCP `verify({ profile: "full" })`).
- Test discovery lacks all-ancestor `lstatSync` symlink rejection, `.git/` post-`realpathSync` denylist, Windows drive normalization, or strict MCP root confinement; static scanners lack per-file size caps or linear-time parsing; or composite runners omit Gate 16.

## 3. Potential Impact
- Unauthorized disclosure of host files outside `repoRoot` or `.git/` internals during local or CI verification.
- Denial of service against developer workstations and CI runners via ReDoS or oversized test payloads, or arbitrary code execution if untrusted test files are dynamically executed instead of statically parsed.
- False-green test quality compliance where tautological, empty, exception-swallowing, or SUT-decoupled theater tests bypass `LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE`.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-099-AST-ANTI-VACUOUS-TEST-GATE`, `LC-099-TEST-QUALITY-VERIFICATION-LIFECYCLE`, `FR-099-AST-ANTI-VACUOUS-TEST-GATE-001`.
