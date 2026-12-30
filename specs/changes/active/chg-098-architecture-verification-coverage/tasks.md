---
id: TSK-PLAN-CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: task-plan
change-id: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE
title: 'Verifiable Tasks Breakdown: Architecture Verification Coverage for Minimal and Full arc42'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 4
  human-review-plan-count: 0
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-098-01
    title: Add Closed JSON Schemas for All 13 Minimal and Full arc42 Sections, Harden Schema Registry, and Sync Architecture Templates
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
      command-or-criteria: pnpm run typecheck && pnpm test -- packages/core/tests/schemas.spec.ts packages/core/tests/architecture-verification.spec.ts
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-02
    title: Implement Hardened architecture-verification.ts Engine with Confined Discovery, ReDoS-Safe Linear Globs, and Synchronous Code-Graph Boundary Fitness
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
      - ArchitectureVerificationEngine.buildCodeGraphDocumentSync
      - ArchitectureVerificationEngine.evaluateArchitectureVerificationEntries
      - ArchitectureVerificationEngine.evaluateComponentBoundaries
      - ArchitectureVerificationEngine.verifyArchitectureCoverage
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts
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
      - ArchitectureGateIntegrators.verifyVerificationEvidenceFile
      - ArchitectureGateIntegrators.buildTestingViolations
      - ArchitectureGateIntegrators.buildTraceabilityViolations
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts packages/core/tests/testing-coverage.spec.ts packages/core/tests/traceability.spec.ts
    assigned-to: agent-developer
    status: PENDING

  - id: TSK-098-04
    title: Synchronize Specialist Agent Directives, Starter Agent Templates, Process Docs, and Complete BDD/Quality Gate Verification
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
    verification:
      method: quality-gate
      command-or-criteria: pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all
    assigned-to: agent-developer
    status: PENDING
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-098-ARCHITECTURE-VERIFICATION-COVERAGE

All tasks trace to `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`, `SEC-REQ-098-01-SAFE-ARCH-VERIFICATION-CONFINEMENT-AND-BOUNDARY-INTEGRITY`, `PRIV-REQ-098-01-ARCH-VERIFICATION-DIAGNOSTIC-AND-EVIDENCE-MINIMIZATION`, and existing component `CMP-083-PDAC-V03-ENGINE`. Every new or modified function MUST satisfy `quality-policy.yaml` (`CC <= 10`, `Cognitive <= 15`, `LOC <= 40`, `MI >= 50`).

| Task ID | Target Files & Scope | Autonomy | Acceptance Criteria & Verification |
| :--- | :--- | :---: | :--- |
| `TSK-098-01` | `schemas/architecture/*.schema.json` (3 minimal updated + 10 full added), `packages/core/src/verifiers/schemas.ts`, `packages/core/src/init/starter-schemas.ts`, `packages/core/src/init/architecture-templates.ts`, `templates/architecture/*.template.md` — Closed Draft 2020-12 schemas for all 13 arc42 sections with optional `verification[]` (requiring non-blank `rationale` on `kind: non-executable`) and `CMP-*` optional `architecture-boundaries`; register in `TYPE_TO_SCHEMA_MAP`, `PREFIX_TAXONOMY`, `STARTER_SCHEMAS_MAP`; fail closed on malformed/poisoned YAML frontmatter in `verifyArtifactsSchemas`; sync templates | `AUTONOMOUS` | All 13 minimal & full arc42 artifacts validate against closed schemas; legacy artifacts without optional fields pass; malformed/poisoned YAML fails closed; `pnpm run typecheck && pnpm test -- packages/core/tests/schemas.spec.ts packages/core/tests/architecture-verification.spec.ts` passes |
| `TSK-098-02` | `packages/core/src/types/index.ts`, `packages/core/src/code-graph/sync-index.ts`, `packages/core/src/code-graph/adapters/polyglot-fallback-adapter.ts`, `packages/core/src/verifiers/architecture-verification.ts` — Confined `docs/architecture/` + `specs/architecture/` discovery (`isSafeWithinRoot` + symlink & `.git/` denylist), single-parser `parseSafeYamlFrontmatter` reuse, linear-time ReDoS-safe glob validator/matcher (`<= 256` chars, `<= 64` items, `<= 4` `*`/segment, no braces/extglob/`..`/`.git`), lazy synchronous `code-graph` document builder & `CMP-*` boundary fitness check (rejecting 0-matched `source-paths`, forbidden imports, and out-of-allowed imports), executable `verification[]` test linkage & `non-executable` non-empty rationale check, workspace-relative POSIX diagnostics with bounded safe metadata | `AUTONOMOUS` | Path traversal, symlink escapes, `.git/` targets, ReDoS globs, poisoned YAML, blank rationales, 0-match `source-paths`, and boundary violations all fail closed in linear time with zero host-path/PII/secret/rationale echo; `pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts` passes |
| `TSK-098-03` | `packages/core/src/verifiers/testing-coverage.ts`, `packages/core/src/verifiers/traceability.ts`, `packages/core/src/pdac/validators-citations-evidence.ts`, `packages/core/src/index.ts`, `packages/cli/src/commands/verify.ts`, `packages/mcp/src/tools/verification.ts` — Wire `verifyArchitectureCoverage` into `verifyTestingCoverage`, `verifyTraceability`, active evidence verification (`EVIDENCE_ALLOWED_TARGET_KINDS` + `docs/architecture` indexing), Markdown reports, and CLI/MCP structured JSON & console outputs preserving 100% backward compatibility | `AUTONOMOUS` | `verify testing` and `verify traceability` dynamically audit instantiated minimal/full arc42 artifacts, preserve backward compatibility for repos without `verification[]`, and emit strictly workspace-relative POSIX paths; `pnpm run typecheck && pnpm test -- packages/core/tests/architecture-verification.spec.ts packages/core/tests/testing-coverage.spec.ts packages/core/tests/traceability.spec.ts` passes |
| `TSK-098-04` | `.agent/agents/{agent-system-architect,agent-qa-engineer,agent-auditor,agent-adversary}.md`, `packages/core/src/init/agent-templates.ts`, `process/05_architecture_arc42_nafv4.md`, plus BDD step bindings for `SB-098-*`, `SEC-REQ-098-01`, `PRIV-REQ-098-01` — Synchronize specialist agent directives, starter templates, and process documentation so minimal/full arc42 verification points are authored, RED-tested, and audited in Checkpoints 1 & 2 | `AUTONOMOUS` | Agent directives, `agent-templates.ts`, and `process/05_architecture_arc42_nafv4.md` aligned; `pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:quality && pnpm run verify:all` all exit `0` |
