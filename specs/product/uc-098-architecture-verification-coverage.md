---
id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: use-case
title: Deterministic Architecture Verification Coverage for Minimal and Full arc42
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---


# UC-098-ARCHITECTURE-VERIFICATION-COVERAGE: Deterministic Architecture Verification Coverage for Minimal and Full arc42

## Summary
As an ACT-HUMAN-ENGINEER
I want architecture artifacts across both `minimal` and `full` arc42 profiles to declare schema-validated verification contracts and component dependency boundaries that are dynamically audited by `verify schemas`, `verify testing`, and `verify traceability` using the code-graph engine
To ensure every executable architectural decision, constraint, and component boundary is backed by deterministic automated tests and passing verification evidence without breaking existing repositories.

## Preconditions
- `[PRE-1]` The repository contains instantiated architecture artifacts under `architecture/`, `docs/architecture/`, and/or `specs/architecture/` following either the `minimal` arc42 profile (`ARCH-INTRO-*`, `CMP-*`, `ADR-*`) or the `full` arc42 profile (adding `architecture-constraints`, `context-and-scope`, `solution-strategy`, `level-1-whitebox`, `runtime-view`, `deployment-view`, `cross-cutting-concepts`, `quality-requirements`, `risks-and-technical-debt`, and `glossary`).
- `[PRE-2]` `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs `aisdlc verify schemas`, `aisdlc verify testing`, or `aisdlc verify traceability` (directly or via `aisdlc verify all` / MCP tools).

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` invokes schema, testing, or traceability verification, transitioning `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE` from `AVC-PENDING` to `AVC-AUDITING`.
2. Schema validation validates all instantiated architecture artifacts against closed JSON Schemas in `schemas/architecture/` (registered in `TYPE_TO_SCHEMA_MAP`), supporting both the 3 extended `minimal` schemas (`ARCH-INTRO-*`, `CMP-*`, `ADR-*` with backward-compatible optional `verification[]` and `CMP-*` optional `architecture-boundaries`) and the 10 new closed schemas for the remaining `full` arc42 sections.
3. The dynamic architecture coverage gate discovers only the architecture documents actually instantiated under `architecture/`, `docs/architecture/`, and `specs/architecture/` (so `minimal` repositories are not penalized for uninstantiated `full` sections, while `full` repositories audit every instantiated section uniformly).
4. For every architecture artifact declaring `verification[]` entries:
   - Each executable entry (`kind` in `fitness-function | contract-test | e2e | bdd | infra-test | performance`) is checked for deterministic linkage to automated tests (`.feature` tags or test files referencing the verification check ID or architecture artifact ID) and passing execution evidence when evidence verification is active.
   - Each `kind: non-executable` entry is permitted only when a non-empty `rationale` is declared for human and transversal audit in Checkpoints 1 and 2.
5. For every `CMP-*` artifact declaring `architecture-boundaries` (`source-paths`, `allowed-dependencies`, `forbidden-dependencies`), the gate evaluates actual source imports deterministically through the existing `code-graph` engine (`packages/core/src/code-graph/`), confirming that `source-paths` matches at least one source file and that no import violates `forbidden-dependencies` or escapes `allowed-dependencies`.
6. Starter templates (`templates/architecture/*.template.md`), starter schemas, and specialist agent directives (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) remain synchronized with the verification contract so verification points are authored, tested in RED, and audited in Checkpoints 1 and 2. The lifecycle transitions to `AVC-VERIFIED`.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` Verification transitions to `AVC-FAILED` and fails closed whenever any instantiated architecture artifact violates a closed `schemas/architecture/` schema, declares an executable `verification[]` entry lacking deterministic test linkage or required passing execution evidence, declares `kind: non-executable` without a non-empty `rationale`, declares `CMP-*` `architecture-boundaries.source-paths` that resolves to zero matched files, or has a code-graph import violating `forbidden-dependencies` or escaping `allowed-dependencies`.

## Non-Functional Constraints
- **Backward Compatibility**: All new `verification[]` and `architecture-boundaries` fields on `ARCH-INTRO-*`, `CMP-*`, and `ADR-*` MUST be optional so existing repositories without them continue passing schema and coverage verification without breaking changes.
- **Fail-Closed Zero-Match Protection**: An `architecture-boundaries.source-paths` glob matching 0 files MUST fail deterministically rather than passing vacuously.
- **Strict Scope Boundary**: General AST Anti-Vacuous Test Gate checks for unit/E2E test suites are explicitly excluded from `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` (deferred to a separate increment, `CHG-099`).
