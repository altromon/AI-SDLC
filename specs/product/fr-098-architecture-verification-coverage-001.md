---
id: FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001
type: functional-requirement
title: Additive Minimal and Full arc42 Verification Schemas, Dynamic Architecture Coverage Gate, Code-Graph Component Boundary Fitness, and Template/Agent Directive Sync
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

1. **Additive JSON Schemas & Verification Contract (`minimal` + `full` arc42)**:
   - The three existing `minimal` architecture schemas (`schemas/architecture/introduction-and-goals.schema.json` for `ARCH-INTRO-*`, `schemas/architecture/component.schema.json` for `CMP-*`, and `schemas/architecture/adr.schema.json` for `ADR-*`) MUST be extended with a backward-compatible optional `verification[]` array where each item declares `id`, `kind` (`fitness-function | contract-test | e2e | bdd | infra-test | performance | non-executable`), `rule`, optional `verified-by-tests`, and a required non-empty `rationale` whenever `kind` is `non-executable`.
   - `schemas/architecture/component.schema.json` (`CMP-*`) MUST additionally support an optional backward-compatible `architecture-boundaries` object declaring `source-paths`, `allowed-dependencies`, and `forbidden-dependencies`.
   - Ten closed JSON Schemas (`additionalProperties: false`) MUST be added in `schemas/architecture/` and registered in `TYPE_TO_SCHEMA_MAP` for the remaining `full` arc42 sections: `architecture-constraints`, `context-and-scope`, `solution-strategy`, `level-1-whitebox`, `runtime-view`, `deployment-view`, `cross-cutting-concepts`, `quality-requirements`, `risks-and-technical-debt`, and `glossary`, each supporting the same optional `verification[]` contract so both `minimal` and `full` arc42 repositories validate deterministically without breaking existing artifacts.

2. **Dynamic Architecture Coverage Gate (`verify testing` & `verify traceability`)**:
   - `verify testing` and `verify traceability` MUST dynamically discover and audit all instantiated architecture documents under `architecture/`, `docs/architecture/`, and `specs/architecture/` uniformly across `minimal` and `full` arc42 profiles (auditing only documents present in the repository).
   - For every instantiated architecture artifact declaring executable `verification[]` entries (`kind != non-executable`), the gate MUST require deterministic linkage to automated tests (`.feature` tags or test files referencing the verification check ID or architecture artifact ID) and passing execution evidence whenever verification evidence checking is active.
   - Entries with `kind: non-executable` MUST be accepted only when accompanied by a non-empty `rationale` (subject to Checkpoint 1 and Checkpoint 2 specialist review) and MUST fail closed if `rationale` is absent or blank.

3. **Code-Graph Component Boundary Fitness Verification**:
   - Whenever a `CMP-*` artifact declares `architecture-boundaries`, the verification gate MUST deterministically evaluate source file dependencies through the existing `code-graph` subsystem (`packages/core/src/code-graph/`).
   - The boundary fitness check MUST fail closed if `source-paths` resolves to 0 matched source files (preventing silent false-green rules).
   - The boundary fitness check MUST fail closed if any resolved dependency import violates `forbidden-dependencies` or escapes `allowed-dependencies`, reporting the offending `CMP-*` ID, source file, and target import path.

4. **Templates & Specialist Agent Directives Synchronization**:
   - `templates/architecture/*.template.md` and starter schemas/templates MUST be synchronized with the `verification[]` contract, `CMP-*` `architecture-boundaries` block, and the 10 `full` arc42 closed schemas.
   - Specialist agent directives (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) MUST be updated so `agent-system-architect` authors `verification[]` points and `CMP-*` boundaries, `agent-qa-engineer` translates executable architecture verification points into failing RED tests, and `agent-auditor` / `agent-adversary` audit `verification[]` coverage and `non-executable` rationales during Checkpoints 1 and 2.

## Rationale

Closing the gap between arc42 architecture specifications and automated verification prevents architectural drift and unverified component coupling across both `minimal` and `full` arc42 repositories while preserving strict backward compatibility for existing projects. Keeping general AST anti-vacuous test auditing separated in `CHG-099` preserves single-use-case cohesion (`1 UC-* = 1 CHG-*`).
