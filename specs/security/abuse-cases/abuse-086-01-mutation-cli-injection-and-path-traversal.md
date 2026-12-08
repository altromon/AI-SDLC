---
id: ABUSE-086-01-MUTATION-CLI-INJECTION-AND-PATH-TRAVERSAL
type: abuse-case
title: Command Injection via Stryker CLI Arguments, Path Traversal/Symlink Escape, and Mutation Report JSON Ratchet Bypass
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
stride-category: tampering
mitigated-by:
  - SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
asvs-controls:
  - V5.1 Input Validation
  - V5.3 Output Encoding and Injection Prevention
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-086-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:f3fa7692d88689705f218b3633b6b44df466f9bb61ba51b008d279ef6e243239
  - id: BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT
    digest: sha256:ccb92d91e25e0d4921a742e3594bf697ea9a21f5d39ee12043fbd53adddc2d46
  - id: LC-086-MUTATION-GATE-LIFECYCLE
    digest: sha256:a5c78608f86e7c0d1093dd3dbe941a4738ca0b12a199dbe66d11941eb5f3d698
  - id: FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
    digest: sha256:9f5e055d8765b7f5bcf44182c069fd2158b9f6947dffb3e09b8b5cc1300ec680
  - id: FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
    digest: sha256:43227f9e55894fd845fcb476710a4ea5265d8558490c14dab9056562ababb7ff
-->

# ABUSE-086-01-MUTATION-CLI-INJECTION-AND-PATH-TRAVERSAL: Command Injection via Stryker CLI Arguments, Path Traversal/Symlink Escape, and Mutation Report JSON Ratchet Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-ROGUE-AGENT`), compromised CI pull request, or crafted CLI invocation exploits `aisdlc verify mutation`, `aisdlc verify all --with-mutation`, and the `@aisdlc/core` `AISDLC007` mutation gate evaluator through three distinct attack surfaces:
1. **OS Command & Argument Injection via `--mutate` / `--config` (`CWE-78`)**: Supplying shell metacharacters (`;`, `&&`, `|`, `` ` ``, `$(...)`, newlines) or injected Stryker CLI flags (`--exec`, `--reporters`, `--testRunner`) inside `--mutate <glob>` or `--config <path>` when `@aisdlc/cli` spawns Stryker via a shell (`shell: true` or `execSync` string interpolation), resulting in arbitrary command execution in local developer or CI runner environments.
2. **Path Traversal and Symlink / NTFS Junction Escape via `--report` and `--baseline` (`CWE-22`, `CWE-59`)**: Providing `..` path traversal segments or planting a symbolic link / Windows NTFS junction at the `--report <path>` or `--baseline <path>` location pointing outside `repoRoot` or into `.git/` (e.g., `.git/hooks/`, `.git/config`, or host secrets). When `--update-baseline` writes `TERM-086-MUTATION-SCORE-BASELINE`, an unconfined path allows arbitrary file overwrite outside the workspace or reading/exfiltrating arbitrary JSON files.
3. **Malformed Mutation Report JSON Prototype Pollution and `NaN`/`Infinity` Ratchet Bypass (`CWE-20`, `CWE-1321`)**: Feeding a crafted or tampered Stryker mutation JSON report containing `__proto__` / `constructor` / `prototype` keys under `files`, non-numeric or missing mutant status counts, or `NaN` / `Infinity` / out-of-range (`< 0` or `> 100`) score values. In JavaScript, `NaN < baseline` evaluates to `false`, allowing a malformed report to silently bypass `ratchet_mode: true` (`AISDLC007`) and transition `LC-086-MUTATION-GATE-LIFECYCLE` into `GATE-PASSED` instead of `GATE-BLOCKED`, or poison `Object.prototype` during report aggregation and `quality-baseline.json` merging.

## 2. Attack Preconditions
- `aisdlc verify mutation` or `aisdlc verify all --with-mutation` runs on a local workstation or CI runner with untrusted `--mutate`, `--config`, `--report`, or `--baseline` inputs, or evaluates a repository-supplied Stryker JSON report or `quality-baseline.json`.
- Stryker invocation uses shell interpolation (`shell: true` / `execSync`), file resolution skips canonical `isSafeWithinRoot` / `realpathSync` workspace confinement, or JSON report parsing omits plain-object key guards and finite `[0, 100]` numeric validation.

## 3. Potential Impact
- Arbitrary code execution on developer machines or CI runners with access to repository secrets and build credentials.
- Arbitrary file read or overwrite outside `repoRoot` (or `.git/` tampering) during mutation report loading or `--update-baseline` persistence.
- Silent bypass of blocking quality gate `AISDLC007` and corruption of `TERM-086-MUTATION-SCORE-BASELINE` / existing AST violations in `quality-baseline.json`.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-086-MUTATION-TESTING-GATE-AND-RATCHET`, `BR-086-01-MUTATION-RATCHET-AND-LICENSE-CONTRACT`, `LC-086-MUTATION-GATE-LIFECYCLE`, `FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET`, `FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL`.
