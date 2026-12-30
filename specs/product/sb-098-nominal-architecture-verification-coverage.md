---
id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
type: structured-behaviour
title: Verify Breaking v7 arc42 Schemas (Gate 8) and Dedicated Gate 15 Architecture Coverage, Evidence Semantics, and Code-Graph Boundaries
status: draft
illustrates:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
  transition: TR-098-PASS
given:
  - "a repository containing instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ across minimal (ARCH-INTRO, CMP, ADR with canonical type architecture-decision-record) and/or full arc42 sections registered in TYPE_TO_SCHEMA_MAP"
  - "every instantiated architecture artifact declares a required non-empty verification[] contract (minItems 1), where executable entries (kind in fitness-function, contract-test, e2e, bdd, infra-test, performance) link deterministically to automated .feature tags or test files and carry active passing evidence in reports/verification-evidence.json (via closed evidenceTargetId / evidenceCitationRecord using unanchored file-level citations or matching check-specific anchor citations), and non-runtime sections satisfy verification[] via kind non-executable entries with a non-empty rationale"
  - "every executable CMP (implementation-type in service, dll, function) declares required architecture-boundaries—and any composite CMP optionally declaring architecture-boundaries conforms—such that all declared source-paths match at least one source file in code-graph and resolved imports satisfy allowed-dependencies (including empty allowed-dependencies) with zero forbidden-dependencies violations"
when: "Gate 8 (aisdlc verify schemas) and dedicated Gate 15 (aisdlc verify architecture / MCP verify_architecture, standalone or orchestrated inside aisdlc verify all) are executed against the repository"
then:
  - "Gate 8 strictly validates every instantiated minimal and full arc42 document against all 13 closed JSON Schemas in schemas/architecture/ with required verification[] and required executable CMP architecture-boundaries and zero legacy exemptions"
  - "Gate 15 dynamically audits only instantiated architecture documents without duplicating execution inside Gate 2 (traceability) or Gate 4 (testing), confirming deterministic test linkage and exact anchored/unanchored passing evidence in reports/verification-evidence.json for all executable verification[] entries while accepting non-executable entries carrying a non-empty rationale"
  - "Gate 15 confirms via code-graph that every required executable CMP boundary (and any declared composite CMP boundary) resolves non-empty source-paths with zero forbidden or out-of-policy dependency imports, transitioning LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE to AVC-VERIFIED"
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---


## Intent

[COVERS: NOMINAL]
Verifies end-to-end nominal v7 architecture verification coverage across both `minimal` and `full` arc42 repositories under Gate 8 (`aisdlc verify schemas`) and dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`, orchestrated inside `aisdlc verify all`), covering all 13 closed `schemas/architecture/` schemas with required `verification[]` (`minItems: 1`) and required `architecture-boundaries` on executable `CMP-*` (`service`, `dll`, `function`; optional on `composite`), dynamic discovery of instantiated documents, deterministic test linkage and exact anchored/unanchored evidence in `reports/verification-evidence.json`, `non-executable` rationale acceptance, and `code-graph` component boundary fitness evaluation.

## Boundaries

Covers `TR-098-PASS` (`AVC-AUDITING -> AVC-VERIFIED`) on `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE` and `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
