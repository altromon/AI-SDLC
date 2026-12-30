---
id: SB-098-FAIL-ARCHITECTURE-VERIFICATION-GAPS
type: structured-behaviour
title: Fail Closed on Missing Verification Contracts, Missing Executable CMP Boundaries, Unlinked or Partially Masked Evidence, Missing Rationale, Empty Source-Paths, or Boundary Violations
status: draft
illustrates:
  - UC-098-ARCHITECTURE-VERIFICATION-COVERAGE
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE
  transition: TR-098-FAIL
given:
  - "a repository with instantiated architecture artifacts under architecture/, docs/architecture/, or specs/architecture/ exhibiting one or more fail-closed violations: (a) missing or empty verification[] on any instantiated minimal or full arc42 document or legacy type adr instead of canonical architecture-decision-record; (b) missing architecture-boundaries on an executable CMP (implementation-type in service, dll, or function); (c) an executable verification[] entry lacking deterministic automated test linkage or lacking active passing evidence in reports/verification-evidence.json; (d) anchored partial-pass masking where reports/verification-evidence.json records an anchored passing citation (anchor check-A) on an architecture artifact while sibling executable check check-B on that artifact has no matching evidence; (e) a kind non-executable verification[] entry with missing or blank rationale; (f) a CMP architecture-boundaries.source-paths glob matching zero source files (on executable or composite CMP); or (g) a code-graph import violating forbidden-dependencies or a cross-component import escaping allowed-dependencies (including allowed-dependencies set to an empty list)"
when: "Gate 8 (aisdlc verify schemas) or dedicated Gate 15 (aisdlc verify architecture / MCP verify_architecture, standalone or orchestrated inside aisdlc verify all) is executed against the repository"
then:
  - "Gate 8 or Gate 15 fails closed with deterministic actionable diagnostics identifying the offending architecture artifact ID, verification entry ID or boundary rule, and exact violation kind (schema violation for missing/empty verification[], disallowed legacy type adr, or missing architecture-boundaries on executable CMP; missing test linkage or missing/failing evidence; unverified sibling check under anchored partial-pass masking; missing non-executable rationale; zero-matched source-paths glob; or forbidden/disallowed import edge)"
  - "LC-098-ARCHITECTURE-VERIFICATION-LIFECYCLE transitions to AVC-FAILED so legacy gaps, partial-pass masking, and silent false-green architecture checks are strictly blocked"
uses-terms:
  - TERM-098-ARCHITECTURE-VERIFICATION-COVERAGE
---


## Intent

[COVERS: FAIL-1]
Verifies fail-closed enforcement across all Gate 8 (`aisdlc verify schemas`) and dedicated Gate 15 (`aisdlc verify architecture` / MCP `verify_architecture`) failure modes:
1. Missing or empty `verification[]` on any instantiated architecture document, or legacy `type: adr` instead of canonical `architecture-decision-record`.
2. Missing `architecture-boundaries` on an executable `CMP-*` (`implementation-type` in `service`, `dll`, `function`).
3. Missing deterministic automated test linkage or missing/failing active evidence in `reports/verification-evidence.json` on an executable `verification[]` entry.
4. Anchored partial-pass masking in `reports/verification-evidence.json`, where an anchored citation (`anchor: <check-id>`) satisfies only that specific check and MUST fail closed for any other unverified executable check on the same architecture document.
5. Missing or blank `rationale` on `kind: non-executable`.
6. Empty `source-paths` glob resolving to 0 matched source files (on executable `CMP-*` or on a `composite` `CMP-*` that declares `architecture-boundaries`).
7. Forbidden dependencies or cross-component imports escaping `allowed-dependencies` (including `allowed-dependencies: []`) detected via `code-graph`.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-098-ARCHITECTURE-VERIFICATION-COVERAGE`, `TR-098-FAIL` (`AVC-AUDITING -> AVC-FAILED`), and `FR-098-ARCHITECTURE-VERIFICATION-COVERAGE-001`.
