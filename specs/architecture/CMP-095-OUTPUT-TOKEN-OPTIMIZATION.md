---
id: CMP-095-OUTPUT-TOKEN-OPTIMIZATION
type: component
title: Output Token Optimization Across Rules, SDD Templates, and Targeted Quality CLI
status: proposed
version: 1.0.0
schema-version: '1.0'
level: 2
bounded-context: AI-SDLC Agent Governance, SDD Scaffolding & Quality Gate
parent-component: CMP-CORE
implementation-type: dll
implements-use-cases:
  - UC-095-OUTPUT-TOKEN-OPTIMIZATION
satisfies-requirements:
  - FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
hosted-in-enclave: SEC-ENC-DMZ
interfaces:
  - name: Cross-IDE Agent Rules & Templates (agent-templates.ts)
    protocol: In-Process API
  - name: Deterministic SDD Change Scaffolding (scaffoldSddChange)
    protocol: In-Process API
  - name: Targeted Quality Gate Engine (verifyQualityGate --files)
    protocol: CLI
supersedes: null
superseded-by: null
citations:
  - id: UC-095-OUTPUT-TOKEN-OPTIMIZATION
    digest: sha256:0d8a51ac746440bd6ac4b29fdea2ad79e18eca0d827fcd00dd58efeefd1aaea3
    comment: Primary use case driving output token optimization.
  - id: FR-095-OUTPUT-TOKEN-OPTIMIZATION-001
    digest: sha256:0d72013d6c8abc2f26c6652341aa8d05e4fa27feba0b2d2fb79a74edc20815b2
    comment: Functional requirements across all four optimization levers.
verification:
  - id: ARCH-VER-CMP-095-01
    kind: contract-test
    rule: "Output token optimization keeps CLI/MCP governance payloads concise and bounded."
    verified-by-tests:
      - packages/core/tests/chg-095-output-token-optimization.spec.ts
architecture-boundaries:
  source-paths:
    - packages/core/src/adapters/sdd/scaffold.ts
  forbidden-dependencies:
    - packages/cli/src/**
    - packages/mcp/src/**
---

# CMP-095-OUTPUT-TOKEN-OPTIMIZATION: Output Token Optimization Across Rules, SDD Templates, and Targeted Quality CLI

## 1. Responsibility & Hexagonal Boundaries
Subcomponent of `CMP-CORE` (`@aisdlc/core` + `@aisdlc/cli`) fulfilling `FR-095-OUTPUT-TOKEN-OPTIMIZATION-001` (`SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION`, `SB-095-FAIL-1-UNSCOPED-OR-BLOATED-ARTIFACTS`) without weakening any of the 12 Quality Gates or 360° traceability:

- **Driving Adapters (`@aisdlc/cli`)**:
  - `aisdlc verify quality --files <paths...>` (`packages/cli/src/index.ts`, `packages/cli/src/commands/verify.ts`): Parses targeted file paths and delegates to `verifyQualityGate`.
  - `aisdlc change new` (`packages/cli/src/commands/sdd.ts`): Invokes deterministic compact SDD scaffolding (`scaffoldSddChange`).
  - `aisdlc sync` (`packages/cli/src/commands/init.ts`): Synchronizes updated cross-IDE rules, agents, and skills.
- **Application Core (`@aisdlc/core`)**:
  - **Targeted Quality Gate (`packages/core/src/verifiers/quality-gate.ts`)**: Resolves and validates `options.files` via workspace confinement (`isSafeWithinRoot`, `safeRealpath`), failing closed on path traversal or missing/non-file targets, and evaluates AST complexity/maintainability exclusively on the supplied files.
  - **Lean SDD Scaffolding (`packages/core/src/adapters/sdd/scaffold.ts`, `templates/sdd/*`)**: Pre-populates citation-based compact `proposal.md`, `spec.md`, `design.md`, and `tasks.md` skeletons without full implementation code blocks and documents `patch` sizing (`<= 2` files).
  - **Cross-IDE Rules & Agent Templates (`packages/core/src/init/agent-templates.ts`)**: Enforces non-overlapping QA/Dev test boundaries, parameterized test matrices, deterministic CLI offloading, surgical `edit_file` edits, and compact tabular audit findings across `.agent/`, `.claude/`, `.cursor/`, and `.github/`.
- **Driven Adapters**: Local repository filesystem (`specs/changes/`, `templates/sdd/`, `.agent/`, `.claude/`, `.cursor/`, `.github/`, source files under workspace root).

## 2. Component Interaction Diagram

```mermaid
flowchart LR
    CLI_Q["aisdlc verify quality --files"] --> QG["quality-gate.ts\n(resolveTargetedQualityFiles\n+ verifyQualityGate)"]
    CLI_C["aisdlc change new"] --> SDD["scaffold.ts\n(scaffoldSddChange)"]
    CLI_S["aisdlc sync"] --> TPL["agent-templates.ts\n(SPECIALIZED_AGENT_TEMPLATES\n+ STARTER_*_RULES)"]

    QG -->|"isSafeWithinRoot / safeRealpath\n(fail-closed)"| SRC["Workspace Source Files"]
    SDD --> CHG["specs/changes/active/<id>/*"]
    TPL --> IDE[".agent/ .claude/ .cursor/ .github/"]
```

## 3. Revision History

| Version | Date | Author | Description | Reference |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-16 | agent-system-architect | Initial component specification for output token optimization | CHG-095-OUTPUT-TOKEN-OPTIMIZATION |
