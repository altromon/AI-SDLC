---
id: CHG-095-OUTPUT-TOKEN-OPTIMIZATION
type: spec-change-proposal
title: "Output Token Optimization across Rules, SDD Templates, and CLI"
status: draft
author: "agent-system-architect"
pdac-scope: cited
citations:
  - id: UC-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:0d8a51ac746440bd6ac4b29fdea2ad79e18eca0d827fcd00dd58efeefd1aaea3
    comment: Primary use case driving this increment.
  - id: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    digest: sha256:13df277f17c45a22935a4d532e98c89ce6bb220ab52db2f29b05e345389ded2e
    comment: Normative requirements for all four optimization levers.
  - id: SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:7c3027d42e8bc33088566e3fe99ad30e1aed4f94861d6619d5485d6fdc681fda
    comment: Nominal end-to-end acceptance behaviour.
  - id: SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS
    digest: sha256:def291d27443255886a3a50c7b53c3360b0434cce32c9a7c7c52356658dd37a3
    comment: Fail-closed confinement and violation rejection behaviour.
  - id: CMP-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:e27e8c9e916dcc808137a9e2659f86c338e14ecc0067138c569312c17bd59b27
    comment: Target architecture component.
---

# Change Proposal: CHG-095-OUTPUT-TOKEN-OPTIMIZATION

## 1. Motivation and Scope
Implements `UC-095-OUTPUT-TOKEN-OPTIMIZATION` and `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001` within `CMP-095-OUTPUT-TOKEN-OPTIMIZATION` to reduce agent output token consumption and quality-gate retry loops with zero governance regression:
1. Synchronized cross-IDE rules & agent templates (`packages/core/src/init/agent-templates.ts`, `.agent/`, `.claude/`, `.cursor/`, `.github/`): non-overlapping QA/Dev test boundaries, parameterized test matrices, deduplicated `agent-developer` directives, surgical `edit_file` guidance, and compact tabular audit findings.
2. Lean citation-based SDD templates (`templates/sdd/`) and deterministic `scaffoldSddChange` pre-fill (`packages/core/src/adapters/sdd/scaffold.ts`) with contract-only `design.md` and `patch` sizing (`<= 2` files).
3. Fast workspace-confined per-file AST verification via `aisdlc verify quality --files <paths...>` (`packages/core/src/verifiers/quality-gate.ts`, `packages/cli/src/commands/verify.ts`, `packages/cli/src/index.ts`).

## 2. Evaluated External Dependencies
- None. Reuses existing `@aisdlc/core` filesystem confinement utilities (`isSafeWithinRoot`, `safeRealpath`) and Commander CLI options. Compliant with `license-policy.yaml`.
