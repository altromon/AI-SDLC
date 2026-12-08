---
id: ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING
type: abuse-case
title: Silent Stale Digest Auto-Refresh and Semantic Stripping Drift Repudiation
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-ROGUE-AGENT
targets-use-case: UC-083-PDAC-V03-CORE
stride-category: repudiation
mitigated-by:
  - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
asvs-controls:
  - V6.2 Cryptographic Algorithms and Integrity
  - V7.2 Audit Trail Non-Repudiation
  - V10.3 Application Integrity and Anti-Tampering
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:2feaa6eec9a4f31820cbd12218e0e37f26b998238a81dd5f8d12e3f3b4f850ee
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:2c2ecf2ec0ab6dd8c156eb5696145f7212f226c31158b1c048110d40385cb4f4
  - id: ACT-THREAT-ROGUE-AGENT
    digest: sha256:08719a09f2b35237b171efd150b1cbd40c3764e0ba41b70c796db314154b47a0
-->

# ABUSE-083-02-SILENT-DIGEST-REFRESH-AND-DRIFT-MASKING: Silent Stale Digest Auto-Refresh and Semantic Stripping Drift Repudiation

## 1. Attack Vector and Exploitation Mechanics
A misaligned or prompt-injected agent (`ACT-THREAT-ROGUE-AGENT`) subverts cryptographic anti-drift governance (`PRODUCT061`) when altering upstream product, security, or architecture contracts:
1. **Silent Drift Masking via CLI or MCP Auto-Fix (`CWE-345`, `CWE-778`)**: Modifying an upstream `UC-*`, `BR-*`, or `SEC-REQ-*` artifact and invoking routine `aisdlc check --fix`, MCP `sdd_check_fix`, or MCP `verify_pdac` with unguarded `autoSync: true` so downstream `sha256:<64-hex>` pins are silently rewritten without human or auditor awareness that downstream implementations and BDD suites are now stale.
2. **Semantic Section-Stripping, Detached-HEAD & Override Evasion (`CWE-328`, `CWE-176`)**: Injecting unreviewed normative overrides under `## Revision History` headings (if stripped prior to hashing), exploiting lone-CR (`0x0D`) vs. CRLF (`0x0D 0x0A`) or UTF-8 `U+FFFD` replacement discrepancies between `pdac-graph.ts` and `bdd-runner.ts`, or running `aisdlc pdac recite` on `main`, `master`, `release/*`, detached `HEAD`, or via a programmatic `branchOverride` parameter to overwrite baseline pins.

## 2. Attack Preconditions
- `@aisdlc/cli` (`check --fix`) or `@aisdlc/mcp` (`sdd_check_fix`, `verify_pdac`) invokes automatic PDaC digest synchronization, or `pdac-graph.ts` strips prose sections / accepts dual canonical-vs-raw digests.
- `aisdlc pdac recite` fails open on detached/unknown `HEAD` or exposes a `branchOverride` bypass parameter.

## 3. Potential Impact
- Upstream specification tampering goes undetected across dependent components and BDD `.feature` files, breaking cryptographic non-repudiation in compliance bundles.
- Cross-platform hash mismatches between Windows CRLF and Linux LF runners mask real drift as false-positive noise.

## 4. Upstream Cryptographic Traceability & Step 5 Migration Note
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-083-PDAC-V03-CORE`, `BR-083-01-DETERMINISTIC-PDAC-CONTRACT`, `ACT-THREAT-ROGUE-AGENT`.
- **Step 5 Migration Note**: Kept isolated outside `product/` (`security/abuse-cases/abuse-083-02-silent-digest-refresh-and-drift-masking.md`) and re-pinned via `aisdlc pdac recite` in Step 5 of `CHG-083`.
