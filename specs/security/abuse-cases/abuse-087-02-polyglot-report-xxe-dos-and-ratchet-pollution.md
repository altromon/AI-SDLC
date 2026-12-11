---
id: ABUSE-087-02-POLYGLOT-REPORT-XXE-DOS-AND-RATCHET-POLLUTION
type: abuse-case
title: PITest XML XXE/Entity-Expansion DoS and Polyglot JSON Normalizer Prototype Pollution or Per-Engine Ratchet Bypass
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-087-POLYGLOT-MUTATION-ENGINES
stride-category: tampering
mitigated-by:
  - SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
asvs-controls:
  - V5.1 Input Validation
  - V5.5 Deserialization Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-087-POLYGLOT-MUTATION-ENGINES
    digest: sha256:1d6d5101fbc4f6d661dcb83f7ab78d474f0ccf5cefbb7077319f5ca9e827c53f
  - id: BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT
    digest: sha256:a1932f7703c3eda0ee3cd2a1166b99818b998d9692bda4479eca26b9f37e4e9a
  - id: LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE
    digest: sha256:7e6d958cfb1bb6b42b50cdfb6a0d0840b4cdf82f85aa4bf7e1afc3c93b68746b
  - id: FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
    digest: sha256:5dafbe4810837d13320a29cd734d5d758e5cccd023a796f508f57a47d6fc8532
  - id: SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
    digest: sha256:b3001368dfebad4147fe18e23fff5777d71be2bede5a7b0ceeb161192637b5a0
-->

# ABUSE-087-02-POLYGLOT-REPORT-XXE-DOS-AND-RATCHET-POLLUTION: PITest XML XXE/Entity-Expansion DoS and Polyglot JSON Normalizer Prototype Pollution or Per-Engine Ratchet Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-ROGUE-AGENT`) or compromised pull request supplies crafted native mutation reports or a tampered `quality-baseline.json` during `REPORT-NORMALIZING` and `EVALUATING` of `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE`:
1. **XML External Entity (XXE), Billion Laughs Entity Expansion, and Malformed XML DoS in PITest `mutations.xml` (`CWE-611`, `CWE-776`)**:
   - Submitting a crafted PITest `mutations.xml` containing `<!DOCTYPE ...>` declarations, external entity definitions (`<!ENTITY xxe SYSTEM "file:///etc/passwd">`), parameter entities, or nested recursive entity expansion ("Billion Laughs" / quadratic blowup) to exfiltrate local files, trigger SSRF, or exhaust CPU/memory on the CI runner.
   - Submitting truncated, deeply nested, or structurally malformed XML with missing `<mutations>` root or bogus `status` attributes to crash the parser or produce a zero-mutant false pass.
2. **Prototype Pollution and `NaN`/`Infinity`/Out-of-Range Score Tampering in Polyglot JSON Normalizers and Per-Engine `quality-baseline.json` (`CWE-1321`, `CWE-20`)**:
   - Injecting `__proto__`, `constructor`, or `prototype` keys into `stryker-net`, `mutmut`, `cargo-mutants` (`outcomes.json`), or `gremlins` JSON reports, or into the `mutation.engines` map of `quality-baseline.json` (e.g., `mutation.engines.__proto__`), to pollute `Object.prototype` during normalization or `--update-baseline` merging.
   - Supplying negative mutant counts, non-numeric or `NaN` / `Infinity` / `-Infinity` / out-of-range (`< 0` or `> 100`) score values in native JSON reports or `mutation.engines.<engine>` entries so JavaScript comparisons (`NaN < baseline === false`) silently bypass the per-engine ratchet (`AISDLC007`) and transition `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE` into `GATE-PASSED` instead of `GATE-BLOCKED`.

## 2. Attack Preconditions
- `aisdlc verify mutation` normalizes a repository-supplied or `--report`-supplied PITest `mutations.xml` or JSON report (`stryker-net`, `mutmut`, `cargo-mutants`, `gremlins`), or reads/updates `mutation.engines.<engine>` in `quality-baseline.json`.
- XML parsing allows `DOCTYPE`/entity resolution or unbounded expansion, or JSON normalizers / per-engine baseline persistence omit dangerous-key rejection (`__proto__`, `constructor`, `prototype`), closed engine-key validation, and strict finite `[0, 100]` numeric bounds checking.

## 3. Potential Impact
- Disclosure of sensitive local files or CI runner Denial of Service via XXE or entity expansion in PITest XML parsing.
- `Object.prototype` pollution across the `@aisdlc/core` verification process, potentially corrupting other gates or persisted AST violation baselines.
- Silent bypass of per-engine mutation ratchet enforcement (`AISDLC007`), allowing regressed stacks to pass CI undetected.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-087-POLYGLOT-MUTATION-ENGINES`, `BR-087-01-POLYGLOT-MUTATION-ENGINE-CONTRACT`, `LC-087-POLYGLOT-MUTATION-ENGINE-LIFECYCLE`, `FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET`, `SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT`.
