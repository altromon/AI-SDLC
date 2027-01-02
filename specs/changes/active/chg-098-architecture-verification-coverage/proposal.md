---
id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: spec-change-proposal
title: "Breaking v7 Architecture Verification Coverage and Dedicated Gate 15 for Minimal and Full arc42"
status: draft
author: "agent-system-architect"
handoff: "HOF-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE"
pdac-scope: cited
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:bf1ea824a353e54fa7df86b34ca8808ce38166c23c3e594bdfe1ac09c7d02520
    comment: Primary use case driving this v7.0.0 major increment.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:d0e2082df98a1dd8008f9c6ccc277ab45b86f91fca9bb00ffb723e41d848f083
    comment: Normative breaking v7 functional requirement across minimal and full arc42 profiles.
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:6108e749fee87c78c576444bd64108ab2e45f1a752d366a3a98457e4d0ff0c5b
    comment: Nominal architecture verification coverage scenario.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:dc4c699507613f0a337b81d326c596919019d8c6c3e3ae9644cda667f7860e42
    comment: Fail-closed architecture verification gaps scenario.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:3dfe6c7d274812c412e7e742cafd19f1998b39e2e4e643818d50236af976ea44
    comment: Workspace confinement, ReDoS-safe glob evaluation, B6-R2 anti-masking, and gate integrity.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:31a82e0c07ad9d6edce249eb9aaa1ff7ee5afb53e5d9bb5668a4512225956bd0
    comment: Workspace-relative POSIX diagnostics, MCP response minimization, and evidence minimization.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:ffb326df57f36d51f9df0414eaee9648e77b550bf06387ced0103028d1485d74
    comment: Existing Level 2 verifier/schema engine reused per YAGNI.
  - id: ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS
    digest: sha256:05a95968a934b4077b1512ce761d42cfe389607b07dbe163b2b447a464759618
    comment: Breaking v7 ADR defining Gate 15, mandatory v7 schemas, B6-R2 evidence contract, and manual v6-to-v7 migration guide.
---

# Change Proposal: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Motivation and Scope (`profile: major`, SemVer `6.4.0 -> 7.0.0`)
Implements `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION`, and `ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS` as a **breaking Major release (`SemVer 6.4.0 -> 7.0.0`)** with **zero backward-compatibility exemptions** and **zero legacy exemptions**, reusing `CMP-083-PDAC-V03-ENGINE` (`packages/core`), `CMP-CLI` (`packages/cli`), `CMP-MCP-SERVER` (`packages/mcp`), and `packages/core/src/code-graph/`:

1. **Breaking v7 Closed Schemas & `B6-R2` Evidence Contract (`TSK-098-01`)**:
   - Enforce required `verification[]` (`minItems: 1`) across all **13 closed Draft 2020-12 JSON Schemas** (`additionalProperties: false`) in `schemas/architecture/` (3 updated `minimal` + 10 new `full` arc42 sections), rejecting legacy `type: adr` in favor of canonical `type: architecture-decision-record`.
   - Enforce required `architecture-boundaries` on all executable `CMP-*` (`implementation-type` in `service | dll | function`) and enforce `implementation-type: "composite"` -> `level: 1` via Draft 2020-12 `allOf`/`if/then` in `schemas/architecture/component.schema.json` (keeping `architecture-boundaries` optional—yet fail-closed when declared—on `composite` Level-1 logical containers).
   - Implement the **`B6-R2` closed evidence schema fix**: add `#/$defs/evidenceTargetId` and closed `#/$defs/evidenceCitationRecord` (`additionalProperties: false`, `required: ["id", "digest"]`, optional `anchor`) in `schemas/product/common.schema.json` (leaving `#/$defs/productArtifactId` untouched) and point `schemas/product/verification-evidence.schema.json` `results[].citations.items.$ref` to `urn:aisdlc:schema:product:common:v1alpha2#/$defs/evidenceCitationRecord`.
   - Register all 13 canonical arc42 types (plus `level-1-whitebox` and `glossary` aliases; omitting any legacy `adr` alias) in `TYPE_TO_SCHEMA_MAP` and `PREFIX_TAXONOMY`, regenerate `packages/core/src/init/starter-schemas.ts` via `npx tsx scripts/generate-starters.ts`, synchronize `templates/architecture/*.template.md` and `packages/core/src/init/architecture-templates.ts`, enforce `schemas.ts` confinement + fail-closed architecture YAML diagnostics, and strip `js-yaml` `mark.snippet`.
2. **Hardened Architecture Verification & Fresh-Disk Code-Graph Boundary Engine (`TSK-098-02`)**:
   - Implement `packages/core/src/verifiers/architecture-verification.ts` and `packages/core/src/code-graph/sync-index.ts`, fix parent-relative `../` imports in `resolveTsJsImport`, extract static `require()`, dynamic `import()`, `import = require()`, and `NoSubstitutionTemplateLiteral` specifiers in `typescript-graph-adapter.ts`, cover `reexports` via `collectOutgoingTargets`, build fresh disk-only `code-graph` (bypassing `.aisdlc/cache/code-graph.json`), fail closed on `CODE_GRAPH_LIMITS.MAX_INDEX_FILES` truncation, enforce linear DP glob matching (`<= 256` chars, `<= 64` items, `<= 2` `**` segments per pattern, `<= 4` `*`/segment), enforce standalone Gate 15 fail-closed checks on missing/malformed frontmatter, missing `id`, unmapped/legacy `type`, missing/empty `verification[]`, or missing executable `CMP-*` `architecture-boundaries`, enforce anti-spoofing `verified-by-tests` + `scanWorkspaceTestsForArchitectureIds`, require non-blank printable `rationale` on `kind: non-executable`, and emit strictly `PRIV-REQ-098-01` workspace-relative POSIX bounded metadata.
3. **Dedicated Quality Gate 15 (`aisdlc verify architecture` + MCP `verify_architecture`, Full Composite Parity) & `B6-R2` Anchored Evidence Precision (`TSK-098-03`)**:
   - Introduce dedicated **Gate 15**: CLI `aisdlc verify architecture` (`packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`, root `package.json` `verify:architecture`, and `STANDARD_AISDLC_SCRIPTS` in `packages/core/src/init/index.ts`), orchestrated across all three full-gate runners: CLI `aisdlc verify all` (`collectSyncNonAsyncGates` + `VERIFY_ALL_GATES_LIST`), MCP `verify({ profile: "full" })` (`packages/mcp/src/tools/composite-gates.ts` `runExtendedGates`), and CLI pre-flight `aisdlc check` (`packages/cli/src/commands/check.ts` `collectPreflightGates`), plus MCP tool `verify_architecture` (`packages/mcp/src/tools/verification.ts` + strict confinement helper in `packages/mcp/src/tools/security.ts`) via `executeSecuredTool` with strict `baseRoot` / explicit non-empty `allowedRoots` confinement and zero raw path echo in responses or audit logs.
   - Keep Gate 2 (`verify traceability`) and Gate 4 (`verify testing`) cleanly decoupled from Gate 15 with zero duplicate execution.
   - Implement `verifyVerificationEvidenceWithTargets` in `validators-citations-evidence.ts` (15 target kinds, symlink-confined `docs/architecture`), inserting `cit.id` into file-wide `passedTargetIds` **ONLY** for unanchored citations (`!cit.anchor`) while anchored citations populate **ONLY** `passedCheckAnchors.get(cit.id)` (eliminating `B6-R2` partial-pass masking).
4. **Self-Dogfooding v7 Migration & Test Fixture Alignment (`TSK-098-04`)**:
   - Migrate all existing architecture artifacts in this repository (`16` in `architecture/`, `24` in `specs/architecture/` + `ADR-098`, normalizing `ADR-081` from `type: adr` to `type: architecture-decision-record`) and `5` in `examples/sentinel-core/architecture/` with truthful `verification[]` and executable `CMP-*` `architecture-boundaries`, update affected test fixtures and root BDD steps/evidence, and prove `pnpm run verify:architecture`, `pnpm run verify:all`, and `pnpm run verify:example` pass 100%.
5. **5-IDE Specialist Agent Parity (`TSK-098-05`)**:
   - Update `packages/core/src/init/agent-templates.ts` (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) and run `pnpm run sync:agents` across all 5 IDE targets (`.agent/`, `.claude/`, `.cursor/`, `.github/`), verified by `packages/core/tests/agent-native-configs-drift.spec.ts`.
6. **Full Documentation, Manuals, Process & GitHub Page Update (`TSK-098-06`)**:
   - Synchronize `site/index.html`, `site/llms.txt`, `site/llms-full.txt`, `docs/index.md`, `docs/roadmap.md` (`zensical.toml` if needed), `README.md`, `packages/{cli,core,mcp}/README.md`, `manuals/man-user-aisdlc.md`, `manuals/man-prod-aisdlc.md`, and `process/{05_architecture_arc42_nafv4,09_agent_protocols,10_quality_management_and_release_gates}.md` to document v7.0.0 strict schemas, Gate 15, and the manual v6 → v7 migration path.

**Explicit Non-Goals**:
- General AST anti-vacuous test assertion auditing is excluded from `CHG-098` and deferred to `CHG-099`.
- Automated `aisdlc migrate` transformation of external v6 architecture artifacts is explicitly out of scope for `CHG-098` (manual v6 → v7 migration steps are documented in `ADR-098`).

## 2. Evaluated External Dependencies
- None. Uses existing Node.js built-ins (`fs`, `path`, `crypto`), `ajv`, `js-yaml`, and `ts-morph` already approved under `license-policy.yaml`.
