---
id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
type: structured-behaviour
title: Fail Closed on Unlinked Executable Verification Entries, Missing Non-Executable Rationale, Forbidden Boundary Imports, or Empty Source-Paths Glob
status: draft
illustrates:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
  transition: TR-098-FAIL
given:
  - a repository with instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ exhibiting one or more verification gaps such as an executable verification[] entry with no matching automated test tag or test reference (or missing/failing active evidence), a kind non-executable verification[] entry with missing or blank rationale, a CMP architecture-boundaries rule whose code-graph imports violate forbidden-dependencies or escape allowed-dependencies, or a CMP architecture-boundaries.source-paths glob matching zero source files
when: aisdlc verify schemas, verify testing, or verify traceability is executed against the repository
then:
  - the verification gate fails closed with deterministic actionable diagnostics identifying the offending architecture artifact ID, verification entry ID or boundary rule, and specific violation kind (schema error, missing test linkage or evidence, missing non-executable rationale, zero-matched source-paths glob, or forbidden/disallowed import edge)
  - LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE transitions to AVC-FAILED so silent false-green architecture checks are blocked
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed enforcement across all four architecture verification failure modes: missing automated test linkage/evidence on executable `verification[]` entries, missing or empty `rationale` on `kind: non-executable`, forbidden or out-of-policy imports detected via `code-graph`, and empty `source-paths` globs that would otherwise pass silently.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `TR-098-FAIL` (`AVC-AUDITING -> AVC-FAILED`), and `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
