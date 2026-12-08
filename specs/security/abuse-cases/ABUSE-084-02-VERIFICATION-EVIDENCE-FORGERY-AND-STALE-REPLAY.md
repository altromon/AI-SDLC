---
id: ABUSE-084-02-VERIFICATION-EVIDENCE-FORGERY-AND-STALE-REPLAY
type: abuse-case
title: Verification Evidence Forgery, Stale Digest Replay, and Symlink Path Escape
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-084-GHERKIN-SB-LC-COMPILER
stride-category: spoofing
mitigated-by:
  - SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
asvs-controls:
  - V6.2 Cryptographic Algorithms and Integrity
  - V7.2 Audit Trail Non-Repudiation
  - V10.3 Application Integrity and Anti-Tampering
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-084-GHERKIN-SB-LC-COMPILER
    digest: sha256:b737e1c65d08024de14a57276b92a8840ce5fba502b7cace1be85b5d1da1b5c1
  - id: BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
    digest: sha256:c112270d9fa246bdf723ac504f7e4c3f3ff3ffecea35e383d0294e005119ebe2
  - id: LC-084-VERIFICATION-EVIDENCE-LIFECYCLE
    digest: sha256:01c078040b292341cc4b1aa308786f04e9eef5a3ef65eecbc69fdf3c62a1a431
  - id: ACT-THREAT-ROGUE-AGENT
    digest: sha256:08719a09f2b35237b171efd150b1cbd40c3764e0ba41b70c796db314154b47a0
-->

# ABUSE-084-02-VERIFICATION-EVIDENCE-FORGERY-AND-STALE-REPLAY: Verification Evidence Forgery, Stale Digest Replay, and Symlink Path Escape

## 1. Attack Vector and Exploitation Mechanics
A misaligned or prompt-injected agent (`ACT-THREAT-ROGUE-AGENT`) attempts to bypass `aisdlc verify testing` (`AISDLC006`, `PRODUCT080`–`PRODUCT081`) without executing passing BDD suites against the current product specifications:
1. **Tampered or Fabricated `reports/verification-evidence.json` (`CWE-345`, `CWE-354`)**: Hand-editing or fabricating `reports/verification-evidence.json` with synthetic `passed` outcomes, truncated/malformed SHA-256 digests, duplicate `test-id`s, disallowed citation target kinds, or extra unvalidated JSON properties (including `__proto__` / `constructor` keys) to pass `verify testing` despite failing or unexecuted tests.
2. **Stale Evidence Replay Across Specification Edits (`CWE-294`, `CWE-345`)**: Replaying a previously valid `reports/verification-evidence.json` after modifying `SB-*`, `FR-*`, or `LC-*` specifications (or exploiting timestamp heuristics or CRLF vs. LF hashing mismatches) so `verify testing` treats outdated verification evidence as `VERIFIED`.
3. **Symlink / Path-Traversal Redirection on Evidence Read/Write (`CWE-59`, `CWE-22`)**: Replacing `reports/` or `reports/verification-evidence.json` with a symlink pointing outside `repoRoot` (or to a cached benign file in another directory) so `bdd-runner.ts` overwrites an arbitrary host file or `verify testing` validates an out-of-workspace file.

## 2. Attack Preconditions
- `aisdlc verify testing` accepts unvalidated JSON shapes, skips recomputing RFC 0038 raw-LF SHA-256 digests (`contentDigestBytes`) against live workspace files, tolerates `failed`/`inconclusive` outcomes, or relies on file timestamps instead of cryptographic digests.
- `bdd-runner.ts` or `verify testing` reads/writes `reports/verification-evidence.json` without `lstat` symlink rejection and `repoRoot` confinement.

## 3. Potential Impact
- Broken or unverified specifications pass Quality Gates (`AISDLC006`, `PRODUCT080`–`PRODUCT081`) with forged or stale verification evidence.
- Arbitrary file overwrite or out-of-repo file read via symlinked `reports/verification-evidence.json`.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-084-GHERKIN-SB-LC-COMPILER`, `BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT`, `LC-084-VERIFICATION-EVIDENCE-LIFECYCLE`, `ACT-THREAT-ROGUE-AGENT`.
