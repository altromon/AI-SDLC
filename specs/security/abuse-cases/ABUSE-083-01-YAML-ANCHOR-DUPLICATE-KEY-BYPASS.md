---
id: ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS
type: abuse-case
title: YAML Anchor Expansion Bomb and Duplicate-Key Schema Shadowing in PDaC Frontmatter
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-COMPLIANCE-SPOOFER
targets-use-case: UC-083-PDAC-V03-CORE
stride-category: tampering
mitigated-by:
  - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
asvs-controls:
  - V5.1 Input Validation
  - V5.5 Deserialization Prevention
  - V13.2 Structured Parser Hardening
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:64a99598f8919a0842d59e9ef43d0d9bc00282eb3c2efb7bc8de377891c7fc24
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:9e8d94954998c7cb00115490070b54b254bc6aa1fc0fcaab8dfe2b0a394df481
  - id: ACT-THREAT-COMPLIANCE-SPOOFER
    digest: sha256:3f76725535f08f5c54cd98be2873f0a9718bbd6a9e32dbd1273c5769c0c66248
-->

# ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS: YAML Anchor Expansion Bomb and Duplicate-Key Schema Shadowing in PDaC Frontmatter

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) crafts malicious YAML inside Markdown specification frontmatters, `citation-sidecar` YAML files, or `verification-evidence` manifests evaluated by `@aisdlc/core`:
1. **Duplicate-Key & Merge-Key (`<<`) Schema Shadowing (`CWE-1389`, `CWE-436`)**: Declaring duplicate YAML mapping keys (e.g., two `status`, `type`, `verification`, or `citations` keys) or unquoted `<<:` merge keys so permissive `yaml.load` callers or divergent frontmatter readers (`schemas.ts`, `pdac-graph.ts`, `traceability.ts`, `duplicates.ts`, `testing-coverage.ts`, `progressive-friction.ts`) observe different values, bypassing closed-schema (`PRODUCT002`) and traceability (`PRODUCT006`/`PRODUCT061`) checks.
2. **Sub-256 KiB YAML Anchor/Alias Billion-Laughs Expansion & Unsafe Tags (`CWE-776`, `CWE-502`)**: Nesting compact recursive YAML anchors (`&a`) and aliases (`*a`) (well under 256 KiB raw bytes) or custom tags (`!tag`, `!!js/function`) that expand exponentially inside `yaml.load` before post-parse checks run, exhausting CI memory/CPU or triggering `__proto__` pollution (`CWE-1321`).

## 2. Attack Preconditions
- Pull request or repository workspace introduces untrusted or agent-authored Markdown/YAML artifacts scanned by `verify:schemas` and `verify:pdac`.
- Frontmatter or sidecar parsers invoke `yaml.load` prior to structural pre-lexing of `&anchor`/`*alias`/`!tag`/`<<:` tokens, permit duplicate keys, or rely on divergent per-verifier regex parsers.

## 3. Potential Impact
- Non-compliant or tampered specifications pass closed `v1alpha2` schema validation via parser-differential shadowing.
- Denial of service against local developer CLI and CI verification pipelines via sub-256 KiB exponential alias expansion.

## 4. Upstream Cryptographic Traceability & Step 5 Migration Note
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-083-PDAC-V03-CORE`, `BR-083-01-DETERMINISTIC-PDAC-CONTRACT`, `ACT-THREAT-COMPLIANCE-SPOOFER`.
- **Step 5 Migration Note**: Kept isolated outside `product/` (`security/abuse-cases/abuse-083-01-yaml-anchor-duplicate-key-bypass.md`); once `abuse-case.schema.json` / sidecar citation support is finalized in Step 5 of `CHG-083`, `citations` pins are re-pinned via `aisdlc pdac recite` against the migrated `product/use-cases/uc-083-pdac-v03-core.md` raw-LF digest.
