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
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:37a77221a01f6a6775f1476537e0acb2bf9ae7320d813cd86487df7b7c6d82e2
  - id: ACT-THREAT-COMPLIANCE-SPOOFER
    digest: sha256:3f76725535f08f5c54cd98be2873f0a9718bbd6a9e32dbd1273c5769c0c66248
-->

# ABUSE-083-01-YAML-ANCHOR-DUPLICATE-KEY-BYPASS: YAML Anchor Expansion Bomb and Duplicate-Key Schema Shadowing in PDaC Frontmatter

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) crafts malicious YAML inside Markdown specification frontmatters, `citation-sidecar` YAML files, or `verification-evidence` manifests evaluated by `@aisdlc/core`:
1. **Duplicate-Key & Merge-Key (`<<`) Schema Shadowing (`CWE-1389`, `CWE-436`)**: Declaring duplicate YAML mapping keys (e.g., two `status`, `type`, `verification`, or `citations` keys) or `<<` merge keys so a permissive YAML loader overwrites keys in memory while line-based extractors read the first occurrence, bypassing closed-schema (`PRODUCT002`) and traceability (`PRODUCT006`/`PRODUCT061`) checks.
2. **YAML Anchor/Alias Billion-Laughs Expansion & Unsafe Tags (`CWE-776`, `CWE-502`)**: Nesting recursive YAML anchors (`&a`) and aliases (`*a`) or custom tags (`!!js/function`) to exhaust CI runner memory/CPU during `aisdlc verify pdac` / `aisdlc verify schemas` or trigger unsafe deserialization and `__proto__` pollution (`CWE-1321`).

## 2. Attack Preconditions
- Pull request or repository workspace introduces untrusted or agent-authored Markdown/YAML artifacts scanned by `verify:schemas` and `verify:pdac`.
- Frontmatter or sidecar parsers permit YAML anchors, aliases, merge keys, duplicate keys, or divergent regex vs. AST extraction.

## 3. Potential Impact
- Non-compliant or tampered specifications pass closed `v1alpha2` schema validation via parser-differential shadowing.
- Denial of service against local developer CLI and CI verification pipelines via exponential alias expansion.

## 4. Upstream Cryptographic Traceability & Step 5 Migration Note
- **Upstream Citations (LF SHA-256)**:
  - `UC-083-PDAC-V03-CORE`: `sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0`
  - `BR-083-01-DETERMINISTIC-PDAC-CONTRACT`: `sha256:37a77221a01f6a6775f1476537e0acb2bf9ae7320d813cd86487df7b7c6d82e2`
  - `ACT-THREAT-COMPLIANCE-SPOOFER`: `sha256:6932b3170506f9642392f860ad4f5036f85df94ec73102be7f75710a7d6102ae`
- **Step 5 Migration Note**: Kept isolated outside `product/` (`security/abuse-cases/abuse-083-01-yaml-anchor-duplicate-key-bypass.md`); once `abuse-case.schema.json` / sidecar citation support is finalized in Step 5 of `CHG-083`, `citations` pins are re-pinned via `aisdlc pdac recite` against the migrated `product/use-cases/uc-083-pdac-v03-core.md` raw-LF digest.
