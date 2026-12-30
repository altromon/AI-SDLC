---
id: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
type: domain-lifecycle
title: Architecture Verification Coverage and Gate 15 Boundary Fitness Lifecycle
status: draft
subject: TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
states:
  - id: AVC-PENDING
    title: Architecture Verification Requested
    initial: true
  - id: AVC-AUDITING
    title: Validating Closed arc42 Schemas (Gate 8) and Architecture Coverage, Evidence, and Code-Graph Boundaries (Gate 15)
  - id: AVC-VERIFIED
    title: Architecture Schemas, Verification Coverage, Evidence, and Component Boundaries Verified
    terminal: true
  - id: AVC-FAILED
    title: Architecture Schema, Coverage, Evidence, or Boundary Violation Detected
    terminal: true
transitions:
  - id: TR-098-START
    title: Begin Architecture Schema and Gate 15 Verification Audit
    from:
      - AVC-PENDING
    to: AVC-AUDITING
    trigger: Gate 8 (aisdlc verify schemas) or dedicated Gate 15 (aisdlc verify architecture / MCP verify_architecture, standalone or via aisdlc verify all) is invoked on a repository with instantiated architecture artifacts
  - id: TR-098-PASS
    title: Pass Gate 8 Closed arc42 Schemas and Gate 15 Coverage, Evidence, and Boundary Fitness Checks
    from:
      - AVC-AUDITING
    to: AVC-VERIFIED
    trigger: All instantiated minimal/full arc42 artifacts validate against all 13 closed schemas (with required verification[] minItems 1, canonical architecture-decision-record type, and required architecture-boundaries on executable CMP), every executable verification entry links to automated tests and passes exact anchored/unanchored verification evidence in reports/verification-evidence.json, non-executable entries carry non-empty rationale, and all required executable and declared composite CMP architecture-boundaries match files with zero forbidden or out-of-policy imports
  - id: TR-098-FAIL
    title: Fail Closed on Schema, Legacy Exemption, Test Linkage, Anchored Evidence, Rationale, Zero-Match Glob, or Boundary Violation
    from:
      - AVC-AUDITING
    to: AVC-FAILED
    trigger: Any instantiated architecture artifact fails closed schema validation (including missing/empty verification[], legacy type adr, or missing architecture-boundaries on executable CMP), lacks deterministic test linkage or active passing evidence in reports/verification-evidence.json (including anchored partial-pass masking), omits non-empty rationale on kind non-executable, resolves CMP source-paths to zero files, or contains an import violating forbidden-dependencies or escaping allowed-dependencies (including empty allowed-dependencies)
---

## Purpose

Defines the deterministic state machine governing `TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE` from discovery of instantiated `minimal` and `full` arc42 documents through strict Gate 8 closed schema validation and dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`) dynamic verification linkage, `reports/verification-evidence.json` anchored/unanchored evidence checks, and `code-graph` component boundary fitness evaluation.

## Invariants

Every non-terminal state (`AVC-PENDING`, `AVC-AUDITING`) has a directed path to a terminal state. Only instantiated architecture files under `architecture/`, `docs/architecture/`, and `specs/architecture/` are audited (so `minimal` repositories are not penalized for uninstantiated `full` sections), with zero legacy exemptions (`SemVer 6.4.0 -> 7.0.0`): all 13 closed arc42 schemas strictly require `verification[]` (`minItems: 1`), legacy `type: adr` is rejected in favor of `architecture-decision-record`, and `architecture-boundaries` is strictly required on all executable `CMP-*` (`service`, `dll`, `function`) and optional—yet enforced fail-closed when declared—on `composite`. Executable verification entries MUST link deterministically to automated tests and satisfy exact anchored (`anchor: <check-id>`) or unanchored passing evidence in `reports/verification-evidence.json` without partial-pass masking, `non-executable` entries MUST provide a non-empty `rationale`, and `CMP-*` `architecture-boundaries` rules MUST fail closed whenever `source-paths` matches zero files or code-graph imports violate `forbidden-dependencies` or escape `allowed-dependencies` (including `allowed-dependencies: []`).

## State Semantics

- `AVC-PENDING`: initial state prior to executing Gate 8 (`aisdlc verify schemas`) or dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, standalone or via `aisdlc verify all`).
- `AVC-AUDITING`: active state in which Gate 8 strictly validates all instantiated architecture artifacts against the 13 closed `schemas/architecture/` schemas, and Gate 15 checks required `verification[]` entries for deterministic test linkage, active anchored/unanchored passing evidence in `reports/verification-evidence.json`, and non-empty `rationale` on `non-executable` entries, while evaluating required executable (and declared composite) `CMP-*` `architecture-boundaries` via `packages/core/src/code-graph/`.
- [AVC-VERIFIED -> NOMINAL]
- [AVC-FAILED -> FAIL]

## Transition Semantics

- `TR-098-START`: `AVC-PENDING -> AVC-AUDITING` when Gate 8 (`verify schemas`) or Gate 15 (`verify architecture` / MCP `verify_architecture`, standalone or via `aisdlc verify all`) starts.
- `TR-098-PASS`: `AVC-AUDITING -> AVC-VERIFIED` when all instantiated `minimal` and `full` arc42 artifacts satisfy all 13 closed schemas (including required `verification[]` and required executable `CMP-*` `architecture-boundaries`), deterministic test linkage and exact `reports/verification-evidence.json` evidence rules, `non-executable` rationale requirements, and code-graph boundary rules.
- `TR-098-FAIL`: `AVC-AUDITING -> AVC-FAILED` when any schema error (missing/empty `verification[]`, legacy `type: adr`, missing `architecture-boundaries` on executable `CMP-*`), missing test linkage or missing/failing/partially-masked evidence, missing `non-executable` rationale, zero-matched `source-paths` glob, or component boundary import violation is detected.

## Boundaries

Applies to `schemas/architecture/`, `TYPE_TO_SCHEMA_MAP`, Gate 8 (`aisdlc verify schemas`), dedicated Gate 15 (`aisdlc verify architecture`, MCP `verify_architecture`, orchestrated inside `aisdlc verify all` without duplicating Gate 2 `traceability` or Gate 4 `testing`), `reports/verification-evidence.json`, `packages/core/src/code-graph/`, `architecture/`, `specs/architecture/`, `examples/sentinel-core/architecture/`, `templates/architecture/*.template.md`, starter assets, `ADR-098`, and `.agent/agents/` within `BC-AI-SDLC-GOVERNANCE`.
