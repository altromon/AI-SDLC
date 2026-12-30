---
id: TSK-PLAN-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: task-plan
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
title: 'Verifiable Tasks Breakdown: Architecture Verification Coverage for Minimal and Full arc42'
version: 1.1.0
schema-version: '1.0'
status: draft
pdac-scope: none
pdac-scope-reason: "Task breakdown delegates canonical PDaC citations to sibling proposal.md, spec.md, and design.md."
governance-summary:
  autonomous-tasks-count: 4
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-098-01
    title: Add Closed JSON Schemas for All 13 Minimal and Full arc42 Sections, Harden Architecture Schema Registry, Regenerate Starter Schemas, and Sync Templates
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
      - SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
      - PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    implements-contracts:
      - ArchitectureSchemaRegistry.TYPE_TO_SCHEMA_MAP
      - ArchitectureSchemaRegistry.inferArtifactTypeFromId
      - ArchitectureSchemaRegistry.verifyArtifactsSchemas
      - ArchitectureSchemaRegistry.getArchitectureTemplates
      - ArchitectureSchemaRegistry.STARTER_SCHEMAS_MAP
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/core/tests/schemas-coverage.spec.ts packages/core/tests/architecture-templates.spec.ts packages/core/tests/architecture-verification.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-02
    title: Implement Hardened architecture-verification.ts Engine, Parent-Relative Code-Graph Import Resolver, Fresh Disk Boundary Fitness, and Anti-Spoofing Linkage
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-098-01
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
      - SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
      - PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    implements-contracts:
      - ArchitectureVerificationEngine.discoverArchitectureArtifacts
      - ArchitectureVerificationEngine.validateBoundaryGlobPattern
      - ArchitectureVerificationEngine.matchSafeGlob
      - ArchitectureVerificationEngine.resolveTsJsImport
      - ArchitectureVerificationEngine.extractTsImports
      - ArchitectureVerificationEngine.buildCodeGraphDocumentSync
      - ArchitectureVerificationEngine.scanWorkspaceTestsForArchitectureIds
      - ArchitectureVerificationEngine.evaluateArchitectureVerificationEntries
      - ArchitectureVerificationEngine.evaluateComponentBoundaries
      - ArchitectureVerificationEngine.verifyArchitectureCoverage
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts packages/core/tests/code-graph-service.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-03
    title: Integrate Architecture Verification Coverage into verifyTestingCoverage, verifyTraceability, Evidence Validation, and CLI/MCP Reporting
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-098-02
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
      - SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY
      - PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION
    implements-contracts:
      - ArchitectureGateIntegrators.verifyTestingCoverage
      - ArchitectureGateIntegrators.verifyTraceability
      - ArchitectureGateIntegrators.verifyVerificationEvidenceWithTargets
      - ArchitectureGateIntegrators.verifyVerificationEvidenceFile
      - ArchitectureGateIntegrators.buildTestingViolations
      - ArchitectureGateIntegrators.buildTraceabilityViolations
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts packages/core/tests/m4-testing-coverage.spec.ts packages/core/tests/testing-coverage-bdd-branches.spec.ts packages/core/tests/graph-traceability-quality-branches.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-04
    title: Synchronize 5-IDE Specialist Agent Directives, Starter Agent Templates, Process Docs, and Complete BDD/Quality Gate Verification
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-098-03
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
      - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    implements-contracts:
      - ArchitectureDirectiveSynchronizer.SPECIALIZED_AGENT_TEMPLATES
      - ArchitectureDirectiveSynchronizer.renderAntigravityAgentFile
      - ArchitectureDirectiveSynchronizer.syncAgents
    verification:
      method: quality-gate
      command-or-criteria: "pnpm run sync:agents && pnpm run check:fix && pnpm run typecheck && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts && pnpm test && pnpm run verify:quality && pnpm run verify:all"
    assigned-to: agent-developer
    status: PENDING
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

All tasks trace to `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION`, and existing component `CMP-083-PDAC-V03-ENGINE`. Every new or modified function MUST satisfy `quality-policy.yaml` (`CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, `MI >= 50`).

| Task ID | Target Files & Scope | Autonomy | Acceptance Criteria & Verification |
| :--- | :--- | :---: | :--- |
| `TSK-098-01` | `schemas/architecture/*.schema.json` (3 minimal updated + 10 full added per `design.md` §2.1), `packages/core/src/verifiers/schemas.ts`, `packages/core/src/pdac/yaml-frontmatter.ts`, `packages/core/src/init/starter-schemas.ts` (regenerated strictly via `npx tsx scripts/generate-starters.ts`), `packages/core/src/init/architecture-templates.ts`, `templates/architecture/*.template.md` — Closed Draft 2020-12 schemas for all 13 arc42 sections with optional `verification[]` (non-blank `rationale` on `kind: non-executable`, safe-relative-path forbidding `\`), `CMP-*` optional `architecture-boundaries` with safe-relative-glob patterns, optional `arc42-section` & `draft` status; register 13 types + `level-1-whitebox`/`glossary` aliases (omitting legacy `adr` alias) in `TYPE_TO_SCHEMA_MAP` & `PREFIX_TAXONOMY`; scope fail-closed malformed/poisoned YAML diagnostics strictly to `architecture/`, `docs/architecture/`, `specs/architecture/` with all-ancestor symlink, post-`realpathSync` `.git/`, and Windows drive normalization; strip `js-yaml` `mark.snippet`; add unit test validating all 13 `templates/architecture/*.template.md` AND `architecture/ARCH-CROSS-001.md` | `AUTONOMOUS` | All 13 `templates/architecture/*.template.md` and `architecture/ARCH-CROSS-001.md` pass `validateArtifactSchema`; legacy `specs/changes/` and `ADR-081` remain intact; malformed/poisoned YAML in architecture directories fails closed without leaking `mark.snippet`; `"pnpm run typecheck && pnpm test -- packages/core/tests/schemas-coverage.spec.ts packages/core/tests/architecture-templates.spec.ts packages/core/tests/architecture-verification.spec.ts"` passes |
| `TSK-098-02` | `packages/core/src/types/index.ts`, `packages/core/src/code-graph/import-resolver.ts`, `packages/core/src/code-graph/adapters/typescript-graph-adapter.ts`, `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `packages/core/src/code-graph/sync-index.ts`, `packages/core/src/verifiers/architecture-verification.ts` — Confined `architecture/` + `docs/architecture/` + `specs/architecture/` discovery (all-ancestor `lstatSync` no-symlink + post-`realpathSync` `.git/` denylist + Windows case-insensitive drive normalization), single-parser `parseSafeYamlFrontmatter` reuse, non-recursive two-pointer/DP linear glob validator/matcher (`<= 256` chars, `<= 64` items, `<= 4` total `**` segments, `<= 4` `*`/segment, no `\`/braces/extglob/`..`/`.git`), fix `resolveTsJsImport` to join `fromDir` + relative specifier before `sanitizeRelativeCandidate`, extract static `require()`/dynamic `import()`/`import = require()` in `typescript-graph-adapter.ts`, fresh disk-only `buildCodeGraphDocumentSync` failing closed on `MAX_INDEX_FILES` truncation (`CODE_GRAPH_INDEX_TRUNCATED`), `collectOutgoingTargets` boundary fitness treating `allowed-dependencies !== undefined` (including `[]`) as active for cross-component workspace targets and `forbidden-dependencies` for both workspace & external specifiers, anti-spoofing `verified-by-tests` (`isPolyglotTestArtifact`, excluding spec/arch dirs, token-boundary matching) + `scanWorkspaceTestsForArchitectureIds` auto-discovery, privacy-safe diagnostics (zero raw path/glob/`assertConfinedPath` `err.message`/`mark.snippet`/`rationale` interpolation) | `AUTONOMOUS` | Parent-relative imports, reexports, `require()`, dynamic `import()`, `allowed-dependencies: []`, stale cache spoofing, index truncation, path traversal, symlink escapes, `.git/` targets, ReDoS globs, spoofed non-test `verified-by-tests`, poisoned YAML, blank rationales, and 0-match `source-paths` all fail closed in linear time with zero host-path/PII/secret/snippet/rationale echo; `"pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts packages/core/tests/code-graph-service.spec.ts"` passes |
| `TSK-098-03` | `packages/core/src/verifiers/testing-coverage.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/pdac/validators-citations-evidence.ts`, `packages/core/src/index.ts`, `packages/cli/src/commands/verify.ts`, `packages/mcp/src/tools/verification.ts` — Export `verifyVerificationEvidenceWithTargets` returning validated fresh-digest `outcome === 'passed'` canonical file-level `artifact.id` + optional `anchor`/`test-id` sets; add all 13 canonical arc42 types plus `'level-1-whitebox'` and `'glossary'` to `EVIDENCE_ALLOWED_TARGET_KINDS`; add symlink-confined `'docs/architecture'` alongside `'architecture'` and `'specs/architecture'` in `indexCrossLayerTargets`; wire `verifyArchitectureCoverage` + `scanWorkspaceTestsForArchitectureIds` into `verifyTestingCoverage` and `verifyTraceability`, Markdown reports, and CLI/MCP structured JSON & console outputs preserving 100% backward compatibility | `AUTONOMOUS` | `verify testing` and `verify traceability` dynamically audit instantiated minimal/full arc42 artifacts across all 3 canonical dirs with auto-discovered architecture/check IDs, validate active file-level evidence with fresh digests, preserve backward compatibility for repos without `verification[]`, and emit strictly workspace-relative POSIX paths; `"pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts packages/core/tests/m4-testing-coverage.spec.ts packages/core/tests/testing-coverage-bdd-branches.spec.ts packages/core/tests/graph-traceability-quality-branches.spec.ts"` passes |
| `TSK-098-04` | `packages/core/src/init/agent-templates.ts`, all 5 IDE targets synced via `pnpm run sync:agents` (`.agent/agents/*.md`, `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.cursor/rules/*.mdc`, `.github/agents/*.agent.md`), `process/05_architecture_arc42_nafv4.md`, plus BDD step bindings for `SB-098-*`, `SEC-REQ-098-01`, `PRIV-REQ-098-01` — Synchronize specialist agent directives across all 5 IDEs, starter templates, and process documentation so minimal/full arc42 verification points are authored, RED-tested, and audited in Checkpoints 1 & 2 | `AUTONOMOUS` | All 5 IDE agent configs stay drift-free (`packages/core/tests/agent-native-configs-drift.spec.ts` passes), `process/05_architecture_arc42_nafv4.md` aligned, and `"pnpm run sync:agents && pnpm run check:fix && pnpm run typecheck && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts && pnpm test && pnpm run verify:quality && pnpm run verify:all"` all exit `0` |
