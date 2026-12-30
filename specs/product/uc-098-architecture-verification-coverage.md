---
id: UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
type: use-case
title: Deterministic Architecture Verification Coverage and Dedicated Gate 15 for Minimal and Full arc42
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


# UC-098-ARCHITECTURE-VERIFICATION-COVERAGE: Deterministic Architecture Verification Coverage and Dedicated Gate 15 for Minimal and Full arc42

## Summary
As an ACT-HUMAN-ENGINEER
I want all architecture artifacts across both `minimal` and `full` arc42 profiles to require closed schema-validated `verification[]` contracts and component `architecture-boundaries` (mandatory on executable `CMP-*`), enforced by Gate 8 (`aisdlc verify schemas`) and a dedicated Quality Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, orchestrated inside `aisdlc verify all`) using `reports/verification-evidence.json` and the `code-graph` engine
To ensure every architectural artifact, executable decision, constraint, and component dependency boundary is backed by deterministic automated tests, exact anchored/unanchored passing verification evidence, and fail-closed boundary fitness with zero legacy exemptions.

## Preconditions
- `[PRE-1]` The repository contains instantiated architecture artifacts under `architecture/`, `docs/architecture/`, and/or `specs/architecture/` following either the `minimal` arc42 profile (`ARCH-INTRO-*`, `CMP-*`, `ADR-*` with canonical `type: architecture-decision-record`) or the `full` arc42 profile (adding `architecture-constraints`, `context-and-scope`, `solution-strategy`, `level-1-whitebox`, `runtime-view`, `deployment-view`, `cross-cutting-concepts`, `quality-requirements`, `risks-and-technical-debt`, and `glossary`).
- `[PRE-2]` `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` runs Gate 8 (`aisdlc verify schemas`) or dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`), either standalone or orchestrated via `aisdlc verify all`.

## Main Flow
1. `ACT-HUMAN-ENGINEER` or `ACT-AI-AGENT` invokes Gate 8 (`aisdlc verify schemas`) and dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`), transitioning `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE` from `AVC-PENDING` to `AVC-AUDITING`.
2. Gate 8 (`aisdlc verify schemas`) strictly validates all instantiated architecture artifacts against all 13 closed JSON Schemas in `schemas/architecture/` (registered in `TYPE_TO_SCHEMA_MAP` for the 3 `minimal` and 10 `full` arc42 sections): every architecture artifact MUST declare a required `verification[]` array (`minItems: 1`) with no legacy exemptions (rejecting legacy aliases such as `type: adr` in favor of canonical `architecture-decision-record`), and every executable `CMP-*` (`implementation-type` in `service | dll | function`) MUST declare `architecture-boundaries` (while `architecture-boundaries` remains optional on `composite` Level-1 logical containers without standalone source code).
3. Dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, orchestrated inside `aisdlc verify all` without duplicating execution inside Gate 2 `traceability` or Gate 4 `testing`) dynamically discovers all architecture documents instantiated under `architecture/`, `docs/architecture/`, and `specs/architecture/` (auditing only documents present so `minimal` repositories are not penalized for uninstantiated `full` sections, while `full` repositories audit every instantiated section uniformly).
4. For every instantiated architecture artifact's required `verification[]` entries, Gate 15 enforces:
   - Each executable entry (`kind` in `fitness-function | contract-test | e2e | bdd | infra-test | performance`) has deterministic linkage to automated tests (`.feature` tags or test files referencing the verification check ID or architecture artifact ID) and active passing evidence in `reports/verification-evidence.json` (which supports canonical architecture target IDs `ARCH-INTRO-*`, `CMP-*`, `ADR-*`, etc. via closed `evidenceTargetId` / `evidenceCitationRecord`, where unanchored citations satisfy file-level coverage and anchored citations `anchor: <check-id>` satisfy only that specific check to prevent partial-pass masking).
   - Each `kind: non-executable` entry (used by non-runtime sections such as Glossary or organizational constraints to satisfy required `verification[]`) carries a non-empty `rationale` for human and transversal audit in Checkpoints 1 and 2.
5. For every executable `CMP-*` (`service`, `dll`, `function`) and any `composite` `CMP-*` that explicitly declares `architecture-boundaries` (`source-paths`, `allowed-dependencies`, `forbidden-dependencies`), Gate 15 evaluates actual source imports deterministically through the existing `code-graph` engine (`packages/core/src/code-graph/`), confirming fail-closed that `source-paths` matches at least one source file and that no import violates `forbidden-dependencies` or escapes `allowed-dependencies` (including `allowed-dependencies: []`).
6. Existing repository architecture documents (`architecture/`, `specs/architecture/`), `examples/sentinel-core/architecture/`, starter templates (`templates/architecture/*.template.md`), starter schemas, and specialist agent directives (`agent-system-architect`, `agent-qa-engineer`, `agent-auditor`, `agent-adversary`) conform to the v7 contract, with external v6-to-v7 migration guidance documented in `ADR-098`. The lifecycle transitions to `AVC-VERIFIED`.

## Failure Conditions
- `[FAIL-1 -> PRE-1]` Verification transitions to `AVC-FAILED` and fails closed whenever any instantiated architecture artifact violates any of the 13 closed `schemas/architecture/` schemas (including missing or empty `verification[]`, legacy `type: adr` instead of canonical `architecture-decision-record`, or missing `architecture-boundaries` on an executable `CMP-*` with `implementation-type` in `service | dll | function`), declares an executable `verification[]` entry lacking deterministic test linkage or active passing evidence in `reports/verification-evidence.json` (including anchored partial-pass masking where an `anchor: <check-id>` citation covers only a sibling check), declares `kind: non-executable` without a non-empty `rationale`, declares `CMP-*` `architecture-boundaries.source-paths` resolving to zero matched files (on executable or composite `CMP-*`), or has a code-graph import violating `forbidden-dependencies` or escaping `allowed-dependencies` (including `allowed-dependencies: []`).

## Non-Functional Constraints
- **Breaking Major Contract (`SemVer 6.4.0 -> 7.0.0`, Zero Legacy Exemption)**: All 13 closed `minimal` and `full` arc42 schemas strictly require `verification[]` (`minItems: 1`), legacy `type: adr` is disallowed in favor of `architecture-decision-record`, and all executable `CMP-*` (`service`, `dll`, `function`) strictly require `architecture-boundaries`. Older projects MUST update their architecture artifacts following the v6-to-v7 migration guidance documented in `ADR-098` (automated `aisdlc migrate` transformation is explicitly out of scope for `CHG-098`).
- **Dedicated Gate Isolation**: Gate 8 (`aisdlc verify schemas`) owns strict structural validation of all 13 closed arc42 schemas, while dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, orchestrated inside `aisdlc verify all`) owns dynamic instantiated architecture coverage and `code-graph` boundary fitness without duplicating execution inside Gate 2 (`verify traceability`) or Gate 4 (`verify testing`).
- **Fail-Closed Zero-Match & Anchored Evidence Precision**: Any `architecture-boundaries.source-paths` glob matching 0 files MUST fail deterministically rather than passing vacuously, and anchored citations (`anchor: <check-id>`) in `reports/verification-evidence.json` MUST satisfy only their exact check ID without masking unverified sibling checks.
- **Strict Scope Boundary**: General AST Anti-Vacuous Test Gate checks for unit/E2E test suites are explicitly excluded from `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE` (deferred to `CHG-099`), and automated `aisdlc migrate` rewriting of external v6 architecture artifacts is explicitly out of scope.
