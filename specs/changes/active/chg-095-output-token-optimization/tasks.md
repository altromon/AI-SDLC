---
id: TSK-PLAN-CHG-095-OUTPUT-TOKEN-OPTIMIZATION
type: task-plan
change-id: CHG-095-OUTPUT-TOKEN-OPTIMIZATION
title: 'Verifiable Tasks Breakdown: Output Token Optimization across Rules, SDD Templates, and CLI'
version: 1.0.0
schema-version: '1.0'
status: draft
governance-summary:
  autonomous-tasks-count: 3
  human-review-plan-count: 1
  ambiguous-count: 0
  high-risk-manual-count: 0
tasks:
  - id: TSK-095-01
    title: Update Rules and Multi-IDE Agent Templates for QA/Dev Boundaries, Parameterized Tests, Surgical Edits, and Compact Audits
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    implements-components:
      - CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    satisfies-requirements:
      - FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    implements-contracts:
      - CrossIdeAgentTemplates.renderAntigravityAgentFile
      - CrossIdeAgentTemplates.renderClaudeAgentFile
      - CrossIdeAgentTemplates.renderCopilotAgentFile
      - CrossIdeAgentTemplates.renderCursorAgentFile
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm run sync:agents && pnpm test -- packages/core/tests/agent-native-configs-drift.spec.ts packages/core/tests/chg-095-output-token-optimization.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-095-02
    title: Refine Lean SDD Templates and Deterministic sdd_change_new Pre-Fill
    complexity: MEDIUM
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    implements-components:
      - CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    satisfies-requirements:
      - FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    implements-contracts:
      - LeanSddScaffolding.scaffoldSddChange
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/sdd-scaffold-citations.spec.ts packages/core/tests/chg-095-output-token-optimization.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-095-03
    title: Implement Targeted aisdlc verify quality --files with Strict Confinement, Baseline Guard, and Fail-Closed Diagnostics
    complexity: MEDIUM
    risk-level: MEDIUM
    autonomy-mode: HUMAN_REVIEW_PLAN
    implements-components:
      - CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    satisfies-requirements:
      - FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    implements-contracts:
      - TargetedQualityGate.resolveTargetedQualityFiles
      - TargetedQualityGate.verifyQualityGate
      - TargetedQualityGate.runVerifyQuality
    verification:
      method: automated-unit-test
      command-or-criteria: pnpm test -- packages/core/tests/ast-quality-gate.spec.ts packages/core/tests/chg-095-quality-files.spec.ts packages/cli/tests/chg-095-quality-files-cli.spec.ts
    assigned-to: agent-developer
    status: COMPLETED

  - id: TSK-095-04
    title: Verify BDD Scenarios, Cross-IDE Sync Parity, Typecheck, and Full 12 Quality Gates
    complexity: LOW
    risk-level: LOW
    autonomy-mode: AUTONOMOUS
    blocked-by:
      - TSK-095-01
      - TSK-095-02
      - TSK-095-03
    implements-components:
      - CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    satisfies-requirements:
      - FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
      - UC-095-OUTPUT-TOKEN-OPTIMIZATION
    implements-contracts:
      - TargetedQualityGate.verifyQualityGate
      - LeanSddScaffolding.scaffoldSddChange
      - CrossIdeAgentTemplates.renderAntigravityAgentFile
    verification:
      method: quality-gate
      command-or-criteria: pnpm run check:fix && pnpm run typecheck && pnpm test && pnpm run verify:all
    assigned-to: agent-developer
    status: COMPLETED
supersedes: null
superseded-by: null
---

# Verifiable Tasks Breakdown: CHG-095-OUTPUT-TOKEN-OPTIMIZATION

All tasks trace to `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001`, `SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION`, `SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS`, and `CMP-095-OUTPUT-TOKEN-OPTIMIZATION`.

| Task ID | Scope | Autonomy | Verification |
| :--- | :--- | :---: | :--- |
| `TSK-095-01` | Rules + `agent-templates.ts` (QA/Dev boundary, parameterized tests, deduplicated `agent-developer`, surgical `edit_file`, compact tabular audits) + `aisdlc sync` | `AUTONOMOUS` | `pnpm run sync:agents && pnpm test` |
| `TSK-095-02` | Lean `templates/sdd/` + `scaffoldSddChange` compact pre-fill, contract-only `design.md`, `patch` sizing (`<= 2` files) | `AUTONOMOUS` | `pnpm test` |
| `TSK-095-03` | `resolveTargetedQualityFiles`, `verifyQualityGate({ files })`, `aisdlc verify quality --files <paths...>` with lexical/realpath confinement (`isWithinRealRoot`), empty/unsupported/parse-error rejection, and `TARGETED_BASELINE_UPDATE_FORBIDDEN` guard | `HUMAN_REVIEW_PLAN` | `pnpm test -- packages/core/tests/ast-quality-gate.spec.ts packages/core/tests/chg-095-quality-files.spec.ts packages/cli/tests/chg-095-quality-files-cli.spec.ts` |
| `TSK-095-04` | BDD scenarios (`sb-095-*`), cross-IDE drift tests, `check:fix`, `typecheck`, `verify:all` | `AUTONOMOUS` | `pnpm run verify:all` |
