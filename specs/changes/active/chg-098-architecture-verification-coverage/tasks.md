---
id: TSK-PLAN-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: task-plan
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
title: 'Verifiable Tasks Breakdown: Breaking v7 Architecture Verification Coverage and Dedicated Gate 15'
version: 2.0.0
schema-version: '1.0'
status: draft
pdac-scope: none
pdac-scope-reason: "Task breakdown delegates canonical PDaC citations to sibling proposal.md, spec.md, and design.md."
governance-summary:
  autonomous-tasks-count: 6
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-098-01
    title: Implement Breaking v7 Closed arc42 Schemas (13), B6-R2 Closed Evidence Definitions, Schema Registry Hardening, Starters, and Templates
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
      - ArchitectureSchemaRegistry.evidenceTargetId
      - ArchitectureSchemaRegistry.evidenceCitationRecord
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/core/tests/schemas-coverage.spec.ts packages/core/tests/architecture-templates.spec.ts packages/core/tests/verifiers-schemas-discovery-paths.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-02
    title: Implement Hardened architecture-verification.ts Engine, Parent-Relative Code-Graph Import Resolver, Fresh-Disk Boundary Fitness, and Anti-Spoofing Linkage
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
      - ArchitectureVerificationEngine.collectOutgoingTargets
      - ArchitectureVerificationEngine.scanWorkspaceTestsForArchitectureIds
      - ArchitectureVerificationEngine.evaluateArchitectureVerificationEntries
      - ArchitectureVerificationEngine.evaluateComponentBoundaries
      - ArchitectureVerificationEngine.verifyArchitectureCoverage
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/code-graph-effectiveness.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-03
    title: Expose Dedicated Gate 15 (CLI verify architecture, verify all Gate 15, MCP verify_architecture) and B6-R2 Unanchored-Only Evidence Target Resolution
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
      - DedicatedGate15AndEvidenceAdapter.verifyVerificationEvidenceWithTargets
      - DedicatedGate15AndEvidenceAdapter.verifyVerificationEvidenceFile
      - DedicatedGate15AndEvidenceAdapter.runVerifyArchitecture
      - DedicatedGate15AndEvidenceAdapter.buildArchitectureViolations
      - DedicatedGate15AndEvidenceAdapter.emitArchitectureJson
      - DedicatedGate15AndEvidenceAdapter.printArchitectureConsole
      - DedicatedGate15AndEvidenceAdapter.registerVerifyArchitectureTool
    verification:
      method: automated-unit-test
      command-or-criteria: "pnpm run typecheck && pnpm test -- packages/cli/tests/verify-cli-orchestration.spec.ts packages/cli/tests/verify-commands.spec.ts packages/mcp/tests/m2-tools-gates.spec.ts packages/mcp/tests/m2-tools-registrars.spec.ts packages/mcp/tests/m2-tools-security.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-04
    title: Self-Dogfood v7 Architecture Migration Across Repo, ADR-098, Sentinel-Core Example, BDD Steps, and Affected Test Fixtures
    complexity: MEDIUM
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
      - ArchitectureSchemaRegistry.verifyArtifactsSchemas
      - ArchitectureVerificationEngine.verifyArchitectureCoverage
      - DedicatedGate15AndEvidenceAdapter.runVerifyArchitecture
    verification:
      method: quality-gate
      command-or-criteria: "pnpm test -- packages/core/tests/init-full-scaffolding.spec.ts packages/core/tests/schemas-coverage.spec.ts packages/cli/tests/standalone-project.spec.ts && pnpm run test:bdd && pnpm run verify:architecture && pnpm run verify:all && pnpm run verify:example"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-05
    title: Synchronize 5-IDE Specialist Agent Directives for Breaking v7 Architecture Verification and Dedicated Gate 15
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-098-04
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
      method: automated-unit-test
      command-or-criteria: "pnpm run sync:agents && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts packages/core/tests/init-agents.spec.ts"
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-06
    title: Update GitHub Page, SEO/LLM Docs, Zensical Docs, Package READMEs, Manuals, and Process Documentation for v7.0.0 Gate 15
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-098-05
    implements-components:
      - CMP-083-PDAC-V03-ENGINE
    satisfies-requirements:
      - FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
      - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
    implements-contracts:
      - DedicatedGate15AndEvidenceAdapter.runVerifyArchitecture
      - DedicatedGate15AndEvidenceAdapter.registerVerifyArchitectureTool
    verification:
      method: quality-gate
      command-or-criteria: "pnpm test -- packages/core/tests/manual-schemas.spec.ts && pnpm run docs:stage && pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:architecture && pnpm run verify:all"
    assigned-to: agent-developer
    status: PENDING
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE (`profile: major`, `6.4.0 -> 7.0.0`)

All tasks trace to `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION`, `ADR-098-ARCHITECTURE-VERIFICATION-GATE-AND-STRICT-ARC42-SCHEMAS`, and `CMP-083-PDAC-V03-ENGINE`. Every new or modified function MUST satisfy `quality-policy.yaml` (`CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, `MI >= 50`).

| Task ID | Target Files & Scope | Autonomy | Acceptance Criteria & Verification |
| :--- | :--- | :---: | :--- |
| `TSK-098-01` | `schemas/architecture/*.schema.json` (3 minimal updated + 10 full added, all requiring `verification[]` `minItems: 1`, canonical `type: architecture-decision-record` with zero legacy `type: adr` exemption, and `architecture-boundaries` required via `if/then` on executable `CMP-*` `service\|dll\|function`, optional on `composite`), `schemas/product/common.schema.json` (`B6-R2` closed `#/$defs/evidenceTargetId` + `#/$defs/evidenceCitationRecord`, leaving `#/$defs/productArtifactId` untouched), `schemas/product/verification-evidence.schema.json` (`results[].citations.items.$ref` -> `#/$defs/evidenceCitationRecord`), `packages/core/src/verifiers/schemas.ts` (`TYPE_TO_SCHEMA_MAP`, `PREFIX_TAXONOMY`, all-ancestor symlink + post-`realpathSync` `.git/` confinement + architecture-scoped fail-closed YAML errors), `packages/core/src/pdac/yaml-frontmatter.ts` (strip `js-yaml` `mark.snippet`), `packages/core/src/init/starter-schemas.ts` (regenerated via `npx tsx scripts/generate-starters.ts`), `templates/architecture/*.template.md`, `packages/core/src/init/architecture-templates.ts` | `AUTONOMOUS` | All 13 closed arc42 schemas enforce required `verification[]` (`minItems: 1`) and executable `CMP-*` `architecture-boundaries` with zero legacy exemptions; `B6-R2` evidence schema accepts canonical architecture IDs while keeping `productArtifactId` strict; all 13 templates pass `validateArtifactSchema`; `"pnpm run typecheck && pnpm test -- packages/core/tests/schemas-coverage.spec.ts packages/core/tests/architecture-templates.spec.ts packages/core/tests/verifiers-schemas-discovery-paths.spec.ts"` passes |
| `TSK-098-02` | `packages/core/src/types/index.ts`, `packages/core/src/verifiers/architecture-verification.ts`, `packages/core/src/code-graph/sync-index.ts`, `packages/core/src/code-graph/import-resolver.ts` (`resolveTsJsImport` `../` parent-relative fix), `packages/core/src/code-graph/adapters/typescript-graph-adapter.ts` (`require()`/`import()`/`import = require()`/`NoSubstitutionTemplateLiteral`), `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts` (`extractPolyglotFileSync`) — Confined discovery (`architecture/`, `docs/architecture/`, `specs/architecture/`), fresh disk-only `code-graph` failing closed on `MAX_INDEX_FILES` truncation (`CODE_GRAPH_INDEX_TRUNCATED`), `collectOutgoingTargets` (incl. `reexports`), linear DP glob matcher (`<= 256` chars, `<= 64` items, `<= 4` `**`, `<= 4` `*`/seg), anti-spoofing `verified-by-tests` (`isPolyglotTestArtifact`, token-boundary ID match) + `scanWorkspaceTestsForArchitectureIds`, `allowed-dependencies !== undefined` active even on `[]`, zero-matched `source-paths` fail-closed, `non-executable` non-blank printable `rationale`, and `PRIV-REQ-098-01` bounded POSIX diagnostics | `AUTONOMOUS` | Parent-relative `../` imports, `reexports`, `require()`, dynamic `import()`, `NoSubstitutionTemplateLiteral`, `allowed-dependencies: []`, stale cache, `MAX_INDEX_FILES` truncation, path escapes, symlinks, `.git/`, ReDoS globs, spoofed test links, blank rationales, and 0-match `source-paths` fail closed in linear time with zero PII/host-path/snippet/rationale echo; `"pnpm run typecheck && pnpm test -- packages/core/tests/code-graph-service.spec.ts packages/core/tests/code-graph-effectiveness.spec.ts"` passes |
| `TSK-098-03` | `packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`, `package.json` (`verify:architecture`), `packages/mcp/src/tools/verification.ts` (`registerVerifyArchitectureTool` via `executeSecuredTool` with `root` confinement & privacy-minimized payload), `packages/core/src/index.ts`, `packages/core/src/pdac/validators-citations-evidence.ts` (`verifyVerificationEvidenceWithTargets`, 15 target kinds in `EVIDENCE_ALLOWED_TARGET_KINDS`, confined `docs/architecture`, unanchored-only `passedTargetIds` + anchored-only `passedCheckAnchors`) — Wire dedicated **Gate 15** into CLI `aisdlc verify architecture`, `aisdlc verify all`, and MCP `verify_architecture`, keeping Gate 2 (`verify traceability`) and Gate 4 (`verify testing`) cleanly decoupled | `AUTONOMOUS` | Dedicated Gate 15 runs standalone via CLI & MCP and inside `aisdlc verify all` with zero duplicate execution in Gates 2/4; `B6-R2` anchored citations (`anchor: check-A`) never mask sibling checks (`check-B`); unconfined MCP roots fail closed without raw path echo; `"pnpm run typecheck && pnpm test -- packages/cli/tests/verify-cli-orchestration.spec.ts packages/cli/tests/verify-commands.spec.ts packages/mcp/tests/m2-tools-gates.spec.ts packages/mcp/tests/m2-tools-registrars.spec.ts packages/mcp/tests/m2-tools-security.spec.ts"` passes |
| `TSK-098-04` | `architecture/*.md` (16), `specs/architecture/*.md` (24 + `ADR-098`, migrating `ADR-081` `type: adr -> architecture-decision-record`), `examples/sentinel-core/architecture/*.md` (5), `tests/steps/` (root BDD bindings & `reports/verification-evidence.json` for `SB-098-*`, `LC-098-*`, `SEC-REQ-098-01`, `PRIV-REQ-098-01`), and affected test fixtures (`packages/core/tests/init-full-scaffolding.spec.ts`, `packages/core/tests/schemas-coverage.spec.ts`, `packages/cli/tests/standalone-project.spec.ts`, `packages/cli/tests/verify-cli-orchestration.spec.ts`, `packages/cli/tests/verify-commands.spec.ts`, `packages/mcp/tests/m2-tools-gates.spec.ts`, `packages/mcp/tests/m2-tools-registrars.spec.ts`) | `AUTONOMOUS` | All repo and `examples/sentinel-core` architecture artifacts satisfy strict v7 schemas with truthful `verification[]` and executable `CMP-*` `architecture-boundaries`; `"pnpm test -- packages/core/tests/init-full-scaffolding.spec.ts packages/core/tests/schemas-coverage.spec.ts packages/cli/tests/standalone-project.spec.ts && pnpm run test:bdd && pnpm run verify:architecture && pnpm run verify:all && pnpm run verify:example"` all exit `0` |
| `TSK-098-05` | `packages/core/src/init/agent-templates.ts` (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) and all 5 IDE targets regenerated via `pnpm run sync:agents` (`.agent/`, `.claude/`, `.cursor/`, `.github/`) | `AUTONOMOUS` | All 5 IDE specialist configs reflect v7 mandatory `verification[]`, executable `CMP-*` `architecture-boundaries`, and Gate 15 audit duties with zero drift; `"pnpm run sync:agents && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts packages/core/tests/init-agents.spec.ts"` passes |
| `TSK-098-06` | `site/index.html`, `site/llms.txt`, `site/llms-full.txt`, `docs/index.md`, `docs/roadmap.md`, `zensical.toml` (if nav updates needed), `README.md`, `packages/cli/README.md`, `packages/core/README.md`, `packages/mcp/README.md`, `manuals/man-user-aisdlc.md`, `manuals/man-prod-aisdlc.md`, `process/05_architecture_arc42_nafv4.md`, `process/09_agent_protocols.md`, `process/10_quality_management_and_release_gates.md` | `AUTONOMOUS` | All GitHub Page, SEO/LLM, Zensical, README, manual, and process docs accurately reflect v7.0.0 (`6.4.0 -> 7.0.0`), strict 13 arc42 schemas, dedicated Gate 15 (`verify architecture` / `verify_architecture`), and manual v6->v7 migration guide (`ADR-098`); `"pnpm test -- packages/core/tests/manual-schemas.spec.ts && pnpm run docs:stage && pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:architecture && pnpm run verify:all"` all exit `0` |
