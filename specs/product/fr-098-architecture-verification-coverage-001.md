---
id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
type: functional-requirement
title: Breaking v7 arc42 Verification Schemas (Gate 8), Dedicated Gate 15 (verify architecture), Anchored Evidence Semantics, Code-Graph Boundary Fitness, and Self-Dogfooding
status: draft
derived-from:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
  - scenario-ref: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---


## Requirement

1. **Strict Breaking v7 Closed arc42 JSON Schemas (`SemVer 6.4.0 -> 7.0.0`, Gate 8 `aisdlc verify schemas`)**:
   - All 13 closed JSON Schemas (`additionalProperties: false`) in `schemas/architecture/`—the 3 `minimal` schemas (`schemas/architecture/introduction-and-goals.schema.json` for `ARCH-INTRO-*`, `schemas/architecture/component.schema.json` for `CMP-*`, and `schemas/architecture/adr.schema.json` for `ADR-*` enforcing canonical `type: architecture-decision-record` with legacy `type: adr` disallowed) plus the 10 new closed schemas registered in `TYPE_TO_SCHEMA_MAP` for the remaining `full` arc42 sections (`architecture-constraints`, `context-and-scope`, `solution-strategy`, `level-1-whitebox`, `runtime-view`, `deployment-view`, `cross-cutting-concepts`, `quality-requirements`, `risks-and-technical-debt`, and `glossary`)—MUST strictly require a non-empty `verification[]` array (`minItems: 1`) with zero legacy exemptions.
   - Each `verification[]` item MUST declare `id`, `kind` (`fitness-function | contract-test | e2e | bdd | infra-test | performance | non-executable`), `rule`, optional `verified-by-tests`, and a required non-empty `rationale` whenever `kind` is `non-executable`. Non-runtime architectural sections (such as Glossary or organizational constraints) satisfy required `verification[]` via an explicit `kind: non-executable` entry carrying a non-empty `rationale`.
   - `schemas/architecture/component.schema.json` (`CMP-*`) MUST strictly require `architecture-boundaries` (`source-paths`, `allowed-dependencies`, `forbidden-dependencies`) on all executable components (`implementation-type` in `service`, `dll`, `function`), while keeping `architecture-boundaries` optional on `composite` Level-1 logical containers without standalone source code (when declared on `composite`, it MUST still conform to the closed schema and be enforced fail-closed).
   - Gate 8 (`aisdlc verify schemas`) MUST reject any instantiated architecture artifact missing `verification[]` (or with empty `verification[]`), using legacy `type: adr`, omitting `rationale` on `kind: non-executable`, or omitting `architecture-boundaries` on an executable `CMP-*`.

2. **Dedicated Quality Gate 15 (`aisdlc verify architecture` & MCP `verify_architecture`)**:
   - The framework MUST introduce a dedicated Quality Gate 15 exposed via CLI (`aisdlc verify architecture`) and MCP (`verify_architecture`) and orchestrated inside `aisdlc verify all`, cleanly separating architecture verification from Gate 2 (`verify traceability`) and Gate 4 (`verify testing`) without duplicating execution in those gates.
   - Gate 15 MUST dynamically discover and audit all instantiated architecture documents under `architecture/`, `docs/architecture/`, and `specs/architecture/` uniformly across `minimal` and `full` arc42 profiles (auditing only documents present so `minimal` repositories are not penalized for uninstantiated `full` sections).
   - For every instantiated architecture artifact's `verification[]` entries, Gate 15 MUST enforce:
     - Every executable entry (`kind != non-executable`) has deterministic linkage to automated tests (`.feature` tags or test files referencing the verification check ID or architecture artifact ID) AND active passing verification evidence in `reports/verification-evidence.json`.
     - `reports/verification-evidence.json` MUST support canonical architecture target IDs (`ARCH-INTRO-*`, `CMP-*`, `ADR-*`, etc.) via closed `evidenceTargetId` / `evidenceCitationRecord`, where unanchored citations satisfy file-level coverage and anchored citations (`anchor: <check-id>`) satisfy only that specific check ID so partial-pass masking of sibling checks fails closed.
     - Every `kind: non-executable` entry carries a non-empty `rationale` (subject to Checkpoint 1 and Checkpoint 2 specialist review) and fails closed if `rationale` is absent or blank.

3. **Code-Graph Component Boundary Fitness Verification (Unified in Gate 15)**:
   - Inside Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`), for every executable `CMP-*` (`service`, `dll`, `function`) and any `composite` `CMP-*` that declares `architecture-boundaries`, the gate MUST deterministically evaluate actual source file dependencies through the existing `code-graph` subsystem (`packages/core/src/code-graph/`).
   - The boundary fitness check MUST fail closed if `source-paths` resolves to 0 matched source files (preventing silent false-green rules).
   - The boundary fitness check MUST fail closed if any resolved dependency import violates `forbidden-dependencies` or if any cross-component import escapes `allowed-dependencies` (including `allowed-dependencies: []`), reporting the offending `CMP-*` ID, source file, and target import path.

4. **Self-Dogfooding, Templates, Specialist Directives & v6-to-v7 Migration Policy**:
   - All existing architecture documents in this repository (`architecture/`, `specs/architecture/`) and `examples/sentinel-core/architecture/`, plus `templates/architecture/*.template.md` and starter schemas/templates, MUST be updated and synchronized to conform to the v7 contract (`verification[]` on all 13 arc42 schemas, canonical `type: architecture-decision-record`, and `architecture-boundaries` on executable `CMP-*`).
   - Specialist agent directives (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) MUST be updated so `agent-system-architect` authors required `verification[]` points and executable `CMP-*` boundaries, `agent-qa-engineer` translates executable architecture verification points into failing RED tests, and `agent-auditor` / `agent-adversary` audit `verification[]` coverage, anchored evidence, and `non-executable` rationales during Checkpoints 1 and 2.
   - Migration guidance for external v6-to-v7 projects MUST be documented in `ADR-098`; automated `aisdlc migrate` transformation of external v6 architecture artifacts is explicitly out of scope for `CHG-098`.

## Rationale

Enforcing mandatory `verification[]` across all 13 closed arc42 schemas and mandatory `architecture-boundaries` on executable `CMP-*` components as a clean `SemVer 6.4.0 -> 7.0.0` major release eliminates legacy blind spots, prevents silent architectural drift and unverified component coupling, and isolates dynamic architecture coverage plus code-graph boundary fitness into dedicated Quality Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`) without polluting Gate 2 (`traceability`) or Gate 4 (`testing`). Keeping general AST anti-vacuous test auditing separated in `CHG-099` preserves single-use-case cohesion (`1 UC-* = 1 CHG-*`).
