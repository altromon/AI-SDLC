---
id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: spec-change-proposal
title: "Architecture Verification Coverage for Minimal and Full arc42"
status: draft
author: "agent-system-architect"
handoff: "HOF-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE"
pdac-scope: cited
citations:
  - id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:fa3a9e26dd85b1234802d5a09e3501f35e338ae206b96f08b64c970bcfc8d484
    comment: Primary use case driving this increment.
  - id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
    digest: sha256:fb76665beb93fa95165ebfb6e8df6d8fd1886450942fcf46cf18ee6b079fac75
    comment: Normative functional requirement across minimal and full arc42 profiles.
  - id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
    digest: sha256:51104b08a449370c886f0401ad44c9ab9d035c5a378c636094946b5c757387bc
    comment: Nominal architecture verification coverage scenario.
  - id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
    digest: sha256:8d0f3d997a623e2b9a26dc1b80a012449e43f964f8a7fac6937b663bd25252d2
    comment: Fail-closed architecture verification gaps scenario.
  - id: SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
    digest: sha256:c7aabb6b9419008bad6dd630ae5e3fc260549596c3a815aa685d2bfb53d996bc
    comment: Workspace confinement, ReDoS-safe glob evaluation, and anti-spoofing gate integrity.
  - id: PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    digest: sha256:4b6c7acdd7b6a74c1a60191ee05e9e144966d44d551f3722af4b622278016cc5
    comment: Workspace-relative POSIX diagnostics and bounded metadata data minimization.
  - id: CMP-083-PDAC-V03-ENGINE
    digest: sha256:4d6c8fa8c6ece834260e9e632417dd05802b72551c21224af1050e3d0e7ca84c
    comment: Existing Level 2 verifier/schema engine reused per YAGNI.
---

# Change Proposal: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

## 1. Motivation and Scope
Implements `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, and `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION` within existing component `CMP-083-PDAC-V03-ENGINE` (consuming `packages/core/src/code-graph/`):

1. **Additive Closed Schemas for All 13 `minimal` + `full` arc42 Sections (`TSK-098-01`)**:
   - Extend the 3 existing `minimal` schemas (`introduction-and-goals.schema.json`, `component.schema.json`, `adr.schema.json`) with backward-compatible optional `verification[]` (plus optional `architecture-boundaries` with safe-relative-glob patterns on `component.schema.json`, optional `arc42-section`, and `draft` status support).
   - Add 10 closed Draft 2020-12 JSON Schemas (`additionalProperties: false`) for the remaining `full` arc42 sections matching all `templates/architecture/*.template.md` and `architecture/ARCH-CROSS-001.md`, register all 13 (plus `level-1-whitebox` and `glossary` aliases, omitting any legacy `adr` alias) in `TYPE_TO_SCHEMA_MAP`, regenerate `packages/core/src/init/starter-schemas.ts` via `npx tsx scripts/generate-starters.ts`, and synchronize `templates/architecture/*.template.md` and `packages/core/src/init/architecture-templates.ts`.
   - Harden `verifyArtifactsSchemas` so malformed/unsafe YAML frontmatter (duplicate keys, anchors/aliases, `__proto__`) inside architecture directories (`architecture/`, `docs/architecture/`, `specs/architecture/`) fails closed (with `js-yaml` `mark.snippet` stripped and zero impact on historical `specs/changes/` files).
2. **Hardened Architecture Verification & Code-Graph Boundary Fitness Engine (`TSK-098-02`)**:
   - Introduce `packages/core/src/verifiers/architecture-verification.ts` (with non-recursive two-pointer/DP linear glob helper capping total `**` segments `<= 4`) to dynamically discover only instantiated architecture artifacts under `architecture/`, `docs/architecture/`, and `specs/architecture/` with strict `repoRoot` confinement (all-ancestor `lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive normalization) and single-parser YAML reuse (`parseSafeYamlFrontmatter` without `mark.snippet` echo).
   - Enforce executable `verification[]` test linkage with anti-spoofing (`verified-by-tests` must match `isPolyglotTestArtifact`, exclude `architecture/`/`docs/architecture/`/`specs/architecture/`/`specs/product/`, and match `entry.id`/`artifact.id` on token boundaries; implicit discovery scans confined workspace tests for discovered architecture/check IDs), non-empty non-control-character `rationale` on `kind: non-executable`, and fresh disk-backed `code-graph` `CMP-*` `architecture-boundaries` evaluation (fixing parent-relative `resolveTsJsImport`, extracting static `require`/`import()`/`import = require`, covering `reexports` via `collectOutgoingTargets`, treating `allowed-dependencies: []` as active zero-cross-component policy, and failing closed on `MAX_INDEX_FILES` truncation or zero-matched `source-paths`), emitting strictly workspace-relative POSIX paths and bounded safe structural metadata without echoing raw untrusted inputs or `assertConfinedPath` messages.
3. **Gate, Evidence & CLI/MCP Reporting Integration (`TSK-098-03`)**:
   - Wire `verifyArchitectureCoverage` into `verifyTestingCoverage`, `verifyTraceability`, and CLI/MCP verification outputs while keeping existing repositories without `verification[]` or `architecture-boundaries` 100% backward-compatible.
   - Export `verifyVerificationEvidenceWithTargets` in `validators-citations-evidence.ts` (using canonical file-level `artifact.id` raw-LF SHA-256 digests with optional `anchor`/`test-id`), register all 13 canonical arc42 types plus `'level-1-whitebox'` and `'glossary'` in `EVIDENCE_ALLOWED_TARGET_KINDS`, and add symlink-confined `'docs/architecture'` alongside `'architecture'` and `'specs/architecture'` in `indexCrossLayerTargets`.
4. **Specialist Agent Directives, 5-IDE Parity & Process Sync (`TSK-098-04`)**:
   - Synchronize `packages/core/src/init/agent-templates.ts`, run `pnpm run sync:agents` across all 5 IDE targets (`.agent/agents/*.md`, `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.cursor/rules/*.mdc`, `.github/agents/*.agent.md`), verify `packages/core/tests/agent-native-configs-drift.spec.ts`, and update `process/05_architecture_arc42_nafv4.md` so `minimal` and `full` architecture verification contracts are authored, RED-tested, and audited in Checkpoints 1 and 2.

**Explicit Non-Goal**: General AST anti-vacuous test assertion auditing is excluded from `CHG-098` and deferred to `CHG-099`.

## 2. Evaluated External Dependencies
- None. Uses existing Node.js built-ins (`fs`, `path`, `crypto`), `ajv`, `js-yaml`, and `ts-morph` already approved under `license-policy.yaml`.
