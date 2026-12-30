---
id: SB-098-NOMINAL-ARCHITECTURE-VERIFICATION-COVERAGE
type: structured-behaviour
title: Verify Minimal and Full arc42 Schemas, Executable Test Linkage, Non-Executable Rationale, and Code-Graph Component Boundaries
status: draft
illustrates:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
  transition: TR-098-PASS
given:
  - a repository containing instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ across minimal (ARCH-INTRO, CMP, ADR) and/or full arc42 sections registered in TYPE_TO_SCHEMA_MAP
  - executable verification[] entries (kind in fitness-function, contract-test, e2e, bdd, infra-test, performance) deterministically linked to automated .feature tags or test files (with passing verification evidence when evidence checking is active), plus optional kind non-executable entries with a non-empty rationale
  - optional CMP architecture-boundaries declarations whose source-paths match at least one source file in code-graph and whose resolved imports satisfy allowed-dependencies with zero forbidden-dependencies violations
when: aisdlc verify schemas, verify testing, and verify traceability are executed against the repository
then:
  - every instantiated minimal and full arc42 document validates cleanly against its closed JSON Schema in schemas/architecture/ while legacy architecture files without optional verification[] or architecture-boundaries remain backward-compatible
  - the dynamic architecture coverage gate audits only instantiated architecture documents, confirms deterministic test linkage (and active passing evidence) for all executable verification[] entries, and accepts non-executable entries carrying a non-empty rationale
  - the code-graph component boundary fitness check confirms non-empty source-paths resolution and zero dependency boundary violations, transitioning LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE to AVC-VERIFIED
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---


## Intent

[COVERS: NOMINAL]
Verifies end-to-end nominal architecture verification coverage across both `minimal` and `full` arc42 repositories, including backward-compatible optional fields, closed `schemas/architecture/` validation, dynamic discovery of instantiated documents, executable test linkage and evidence verification, `non-executable` rationale acceptance, and code-graph component boundary fitness evaluation.

## Boundaries

Covers `TR-098-PASS` (`AVC-AUDITING -> AVC-VERIFIED`) on `LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE` and `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
