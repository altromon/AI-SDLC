---
id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
type: domain-lifecycle
title: Architecture Verification Coverage and Boundary Fitness Lifecycle
status: draft
subject: TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
states:
  - id: AVC-PENDING
    title: Architecture Verification Requested
    initial: true
  - id: AVC-AUDITING
    title: Validating arc42 Schemas, Dynamic Verification Linkage, Evidence, and Code-Graph Boundaries
  - id: AVC-VERIFIED
    title: Architecture Verification Coverage and Component Boundaries Verified
    terminal: true
  - id: AVC-FAILED
    title: Architecture Verification Coverage or Boundary Violation Detected
    terminal: true
transitions:
  - id: TR-098-START
    title: Begin Architecture Verification Coverage Audit
    from:
      - AVC-PENDING
    to: AVC-AUDITING
    trigger: verify schemas, verify testing, or verify traceability is invoked on a repository with instantiated architecture artifacts
  - id: TR-098-PASS
    title: Pass Architecture Schema, Coverage, Evidence, and Boundary Fitness Checks
    from:
      - AVC-AUDITING
    to: AVC-VERIFIED
    trigger: All instantiated minimal/full arc42 artifacts validate against closed schemas, every executable verification entry links to automated tests (and passes active evidence checks), non-executable entries carry non-empty rationale, and all declared CMP architecture-boundaries match files with zero forbidden or out-of-policy imports
  - id: TR-098-FAIL
    title: Fail Closed on Schema, Test Linkage, Rationale, Zero-Match Glob, or Boundary Violation
    from:
      - AVC-AUDITING
    to: AVC-FAILED
    trigger: Any instantiated architecture artifact fails closed schema validation, lacks test linkage or active evidence for an executable verification entry, omits non-empty rationale on kind non-executable, resolves CMP source-paths to zero files, or contains an import violating forbidden-dependencies or escaping allowed-dependencies
---

## Purpose

Defines the deterministic state machine governing `TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE` from discovery of instantiated `minimal` and `full` arc42 documents through schema validation, executable verification test linkage, evidence verification, and code-graph component boundary fitness evaluation.

## Invariants

Every non-terminal state (`AVC-PENDING`, `AVC-AUDITING`) has a directed path to a terminal state. Only instantiated architecture files under `architecture/`, `docs/architecture/`, and `specs/architecture/` are audited, preserving backward compatibility for `minimal` and legacy repositories. Executable verification entries MUST link deterministically to automated tests, `non-executable` entries MUST provide a non-empty `rationale`, and `CMP-*` `architecture-boundaries` rules MUST fail closed whenever `source-paths` matches zero files or code-graph imports violate dependency boundaries.

## State Semantics

- `AVC-PENDING`: initial state prior to executing architecture schema, testing, or traceability verification.
- `AVC-AUDITING`: active state in which instantiated architecture artifacts are schema-validated against `schemas/architecture/`, executable `verification[]` entries are checked for test linkage and passing evidence, `non-executable` entries are checked for non-empty `rationale`, and `CMP-*` `architecture-boundaries` are evaluated via `packages/core/src/code-graph/`.
- [AVC-VERIFIED -> NOMINAL]
- [AVC-FAILED -> FAIL]

## Transition Semantics

- `TR-098-START`: `AVC-PENDING -> AVC-AUDITING` when architecture schema, testing, or traceability verification starts.
- `TR-098-PASS`: `AVC-AUDITING -> AVC-VERIFIED` when all instantiated `minimal` and `full` arc42 artifacts satisfy closed schemas, verification linkage/evidence rules, non-executable rationale requirements, and code-graph boundary rules.
- `TR-098-FAIL`: `AVC-AUDITING -> AVC-FAILED` when any schema error, missing test linkage/evidence, missing `non-executable` rationale, zero-matched `source-paths` glob, or component boundary import violation is detected.

## Boundaries

Applies to `schemas/architecture/`, `TYPE_TO_SCHEMA_MAP`, `verify schemas`, `verify testing`, `verify traceability`, `packages/core/src/code-graph/`, `templates/architecture/*.template.md`, starter assets, and `.agent/agents/` within `BC-AI-SDLC-GOVERNANCE`.
