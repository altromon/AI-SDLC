---
id: ABUSE-085-02-SDD-MCP-GRAPH-INJECTION-AND-GUARD-BYPASS
type: abuse-case
title: Artifact ID and YAML Injection in SDD/MCP, Dashboard Graph XSS, and Post-Edit Guard Bypass
status: draft
version: 0.1.0
schema-version: '1.0'
primary-threat-actor: ACT-THREAT-COMPLIANCE-SPOOFER
targets-use-case: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
stride-category: tampering
mitigated-by:
  - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
asvs-controls:
  - V5.1 Input Validation
  - V5.2 Sanitization and Sandboxing
  - V5.3 Output Encoding and Injection Prevention
  - V12.3 File Execution and Path Traversal Prevention
supersedes: null
superseded-by: null
---

<!--
citations:
  - id: UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
    digest: sha256:b1e784e4be1bff3e5896d37c6ef05517a88bee8cee71f34f0d4c05623ed9fefa
  - id: BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT
    digest: sha256:c932e46c54024d98b5200cc4dd4cdb391f984cf0185b95b8c209651da9031df8
-->

# ABUSE-085-02-SDD-MCP-GRAPH-INJECTION-AND-GUARD-BYPASS: Artifact ID and YAML Injection in SDD/MCP, Dashboard Graph XSS, and Post-Edit Guard Bypass

## 1. Attack Vector and Exploitation Mechanics
An adversary (`ACT-THREAT-COMPLIANCE-SPOOFER`) exploits the newly expanded PDaC v0.3 (`LC-*`, `SB-*`, `TERM-*`, `CON-*`) input, serialization, and hook surfaces across SDD/MCP, dashboard reporting, and post-edit guards:
1. **Untrusted Artifact ID, Path Traversal, and YAML Injection in `sdd_deposit` and `sdd integrate` (`CWE-22`, `CWE-74`, `CWE-94`)**: Supplying crafted `LC-*`, `SB-*`, `TERM-*`, or `CON-*` identifiers or change slugs containing `..`, path separators, null bytes, newlines, or YAML control tokens (`---`, anchors/aliases, duplicate keys) to `sdd_deposit` (`packages/mcp/src/tools/lifecycle.ts`), `scaffold.ts`, or `integration.ts` to write or promote files outside `specs/`, inject forged frontmatter fields (e.g., `status: active`), or re-inject fenced Gherkin blocks into `FR-*` specs.
2. **HTML/JSON Script Break-Out (Stored XSS) & Prototype Pollution in `dashboard-graph.ts` (`CWE-79`, `CWE-116`, `CWE-1321`)**: Authoring malicious `TERM-*`, `LC-*`, `SB-*`, or `CON-*` titles, IDs, or relation keys containing `</script>`, `<img onerror=...>`, or `__proto__`/`constructor` keys so `dashboard-graph.ts` and the HTML dashboard renderer emit unescaped inline JSON/HTML payloads that execute arbitrary JavaScript when a reviewer opens the dashboard report.
3. **Post-Edit Hook Evasion & Out-of-Workspace File Read in `scripts/guard-post-edit.cjs` (`CWE-22`, `CWE-693`)**: Editing PDaC v0.3 `SB-*` or `LC-*` specifications that no longer contain inline ` ```gherkin ` blocks so the legacy hook silently skips compliance reminders, or passing a crafted `tool_input.Path` containing `../` or a symlink pointing outside `process.cwd()` so `guard-post-edit.cjs` reads arbitrary local files or misclassifies `tests/features/*.feature` edits.

## 2. Attack Preconditions
- `sdd_deposit`, `scaffold.ts`, and `integration.ts` accept `LC-*`, `SB-*`, `TERM-*`, or `CON-*` references without strict canonical ID regex validation, YAML safe serialization, and `repoRoot` path confinement.
- `dashboard-graph.ts` or the dashboard HTML reporter serializes newly included `TERM-*`/`LC-*`/`SB-*`/`CON-*` metadata into HTML/script contexts without safe escaping or plain-object key guards.
- `scripts/guard-post-edit.cjs` resolves `tool_input.Path` without workspace confinement or symlink checks and only inspects for ` ```gherkin ` substrings instead of PDaC v0.3 `SB-*`/`LC-*` artifacts.

## 3. Potential Impact
- Unauthorized file promotion, path escape outside `specs/`, or YAML frontmatter/handoff tampering via MCP or SDD commands.
- Arbitrary script execution in developer/reviewer browsers when inspecting generated HTML traceability dashboards.
- Silent bypass of post-edit Gherkin extraction and PDaC recitation reminders when modifying `SB-*` or `LC-*` specifications.

## 4. Upstream Cryptographic Traceability
- **Upstream References (digests recorded exclusively in canonical `citations` carrier)**: `UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS`, `BR-085-01-PDAC-V03-SUBSYSTEM-AND-MIGRATION-CONTRACT`.
