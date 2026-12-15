---
id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
type: functional-requirement
title: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal
status: active
derived-from:
  - UC-083-PDAC-V03-CORE
verification:
  - scenario-ref: SB-083-PDAC-VALIDATION
---

<!--
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:e36fc5becfefc5507aee3d442ae5568c5434559ae133f20fb05604016b69eaf7
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:123746357326070006a5dfd7b35d1587e15c777bddc40d54c8e0e262a7b7fdeb
-->
## Requirement

# FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal

## 1. Normative Specification
0. **Mandatory Fenced-Code & HTML-Comment Stripping Prior to Body Token Scanning**:
   - Before scanning any Markdown body for `##` section boundaries, `[<STATE-ID> -> NOMINAL | FAIL]` polarity tags (`AISDLC002`), `[PRE-k]` and `[FAIL-j -> ...]` tags (`AISDLC004`), or `[COVERS: NOMINAL | FAIL-j]` markers (`AISDLC004`), the parser MUST strip fenced code blocks (```` ``` ```` and `~~~`) and HTML comments (`<!-- ... -->`) so sample snippets or comments never spoof or break policy validation.
1. **`AISDLC002` — 4-Role `LC-*` Topology with Strict 1-to-1 Single-Polarity Terminal Tags**:
   - Every Domain Lifecycle (`LC-*`) MUST contain:
     - Exactly `1` initial state (`initial: true`, `terminal: false`/omitted),
     - At least `1` intermediate state (`initial: false`/omitted, `terminal: false`/omitted),
     - At least `2` terminal states (`terminal: true`) whose local state IDs are deterministically classified inside `## State Semantics` (or `## Semántica de Estados`) using closed `[<STATE-ID> -> NOMINAL]` and `[<STATE-ID> -> FAIL]` tags under a strict **1-to-1 single-polarity mapping**:
       - Each `terminal: true` state MUST carry exactly one polarity (`NOMINAL` OR `FAIL`, never both; contradictory dual `[<STATE-ID> -> NOMINAL]` + `[<STATE-ID> -> FAIL]` on the same state MUST be rejected),
       - Any polarity tag targeting an unknown local state ID or a non-terminal state (`terminal !== true`) MUST be rejected,
       - There MUST be `>= 1` `NOMINAL` terminal, `>= 1` `FAIL` terminal, and `0` unclassified `terminal: true` states.
   - Any `LC-*` violating this 4-role topology or 1-to-1 single-polarity contract MUST emit `AISDLC002` (`error`).
2. **`AISDLC003` — `LC-*` Liveness & Zero-Deadlock Invariant**:
   - Every non-terminal state (`terminal !== true`) in `LC-*` MUST have `>= 1` outgoing transition AND a directed transition path reaching at least one `terminal: true` state (detected via reverse BFS/DFS from all `terminal: true` states). Non-terminal sinks or inescapable loops without exit to a terminal state MUST emit `AISDLC003` (`error`).
3. **`AISDLC004` — `UC-*` `[PRE-k]` & `[FAIL-j -> PRE-k | BR-*]` and Deterministic `SB-*` `[COVERS: NOMINAL | FAIL-j]` 1:1 Coverage**:
   - Preserving 100% upstream closed `structured-behaviour.schema.json` (`additionalProperties: false`) with zero heuristic guessing, every non-retired `SB-*` illustrating a `UC-*` (`illustrates: [UC-*]`) MUST declare a deterministic coverage marker `[COVERS: NOMINAL]` or `[COVERS: FAIL-j]` under `## Intent` (`## Intención`).
   - Every non-ratcheted Use Case (`UC-*`) MUST declare:
     - At least `1` numbered precondition `[PRE-k]` (`k >= 1`) under `## Preconditions` / `## Precondiciones` (without duplicate `PRE-k` IDs),
     - At least `1` structured failure condition `[FAIL-j -> <TARGET>]` under `## Failure Conditions` / `## Condiciones de Fallo` (without duplicate `FAIL-j` IDs) where each `<TARGET>` resolves to a declared local `PRE-k` in the same `UC-*` or to a `BR-*` listed in the `UC-*`'s `governed-by` array,
     - Strict 1:1 `SB-*` (`illustrates: [UC-*]`) coverage: `[COVERS: NOMINAL]` and every declared `[FAIL-j]` MUST be covered by a dedicated non-retired `SB-*` (rejecting missing nominal or failure coverage, duplicate `[COVERS: FAIL-j]` claims across `SB-*` files for the same `UC-*`, `[COVERS: FAIL-j]` referencing an undeclared `FAIL-j`, or an `SB-*` illustrating a non-ratcheted `UC-*` without a valid `[COVERS: ...]` marker).
   - Violations on non-ratcheted `UC-*` / `SB-*` artifacts MUST emit `AISDLC004` (`error`).
4. **`AISDLC008` — Executable `scenario-ref` Verification, `SEC-REQ`/`PRIV-REQ` = `QR` Gate & Complete Removal of Heuristics and Untagged Fallbacks**:
   - In `packages/core/src/verifiers/testing-coverage.ts`, `NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, and `INVALID_KEYWORDS` regex heuristics AND the structural untagged fallbacks (`chunk.isOutline && !isInvalid` in `isBoundaryScenario` and `!isInvalid && !isBoundary` in `classifyScenarioChunk`) MUST be removed completely; `isRequirementArtifact` and `auditRequirement` MUST also recognize PDaC v0.3 `functional-requirement`, `quality-requirement`, and `constraint` types and treat resolved `verification[].scenario-ref` (`SB-*`) linkage as valid deterministic verification.
   - Non-ratcheted `FR-*`, `QR-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts that omit `verification[].scenario-ref` (using prose-only `verification[].scenario`) or exhibit `SEC-REQ`/`PRIV-REQ` schema/section/stale-citation violations MUST emit `AISDLC008` (`error`).
5. **Step 5 Self-Migration**:
   - During Step 5 of `CHG-083`, this requirement MUST be migrated to `product/requirements/functional/fr-083-04-lifecycle-topology-traceability-and-zero-heuristics.md` (`type: functional-requirement`, `derived-from: [UC-083-PDAC-V03-CORE, BR-083-01-DETERMINISTIC-PDAC-CONTRACT]`, `verification[].scenario-ref` citing `SB-083-*`).

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS @automated @regression
Feature: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal
  As a quality or architecture auditor
  I want deterministic AISDLC002, AISDLC003, AISDLC004, and AISDLC008 policy enforcement without regex heuristics or untagged fallbacks
  So that lifecycles enforce single-polarity liveness, SB-* markers cover nominal/failure paths 1:1, and untagged scenarios cannot bypass BDD gates

  @nominal
  Scenario: Complete LC-*, UC-*, SB-*, FR-*, SEC-REQ-*, and PRIV-REQ-* graph passes AISDLC002-004 and AISDLC008 with deterministic COVERS markers
    Given a Domain Lifecycle "LC-*" declaring 1 initial state, 1 intermediate state, and single-polarity "[VALIDATED -> NOMINAL]" plus "[REJECTED -> FAIL]" terminals
    And a Use Case "UC-*" declaring "[PRE-1]" and "[FAIL-1 -> PRE-1]" covered 1:1 by "SB-*" artifacts declaring "[COVERS: NOMINAL]" and "[COVERS: FAIL-1]" under "## Intent"
    And "FR-*", "QR-*", "SEC-REQ-*", and "PRIV-REQ-*" reference those "SB-*" artifacts via "verification[].scenario-ref"
    When the AI-SDLC policy verifier and "verifyTestingCoverage" execute
    Then 0 "AISDLC002", "AISDLC003", "AISDLC004", or "AISDLC008" errors are reported
    And "testing-coverage.ts" contains zero "*_KEYWORDS" heuristics and zero untagged nominal/boundary fallbacks

  @boundary
  Scenario Outline: Policy validators pinpoint single-polarity, fenced-comment, COVERS 1:1, and scenario-ref boundary violations
    Given an unratcheted model fixture with "<policy_violation>"
    When the AI-SDLC policy verifier evaluates the fixture
    Then diagnostic error "<expected_aisdlc_code>" is reported

    Examples:
      | policy_violation                                                                     | expected_aisdlc_code |
      | LC with initial and 2 terminals "[OK -> NOMINAL]" / "[ERR -> FAIL]" but 0 intermediates | AISDLC002         |
      | LC terminal state "DONE" annotated with both "[DONE -> NOMINAL]" and "[DONE -> FAIL]" | AISDLC002            |
      | LC polarity tag "[PROCESSING -> NOMINAL]" targeting a non-terminal state             | AISDLC002            |
      | LC intermediate two-state cycle A <-> B with no transition exiting to a terminal     | AISDLC003            |
      | UC "[FAIL-1 -> BR-999]" referencing a BR-* absent from UC "governed-by"              | AISDLC004            |
      | two SB-* files claiming duplicate "[COVERS: FAIL-1]" or "[FAIL-1]" hidden in comment | AISDLC004            |
      | unratcheted SEC-REQ-* using inline prose "verification[].scenario" instead of SB ref | AISDLC008            |

  @invalid
  Scenario: Untagged Scenarios and Scenario Outlines with prose keywords fail variant checks without explicit tags or SB scenario-ref
    Given a test feature with an untagged "Scenario: happy normal flow" and an untagged "Scenario Outline: limit range check"
    When "verifyTestingCoverage" audits variant and requirement coverage
    Then neither keyword matching nor untagged Scenario/Scenario Outline fallbacks mark "@nominal" or "@boundary" as covered
```

## Rationale

Enforces deterministic PDaC v0.3 core governance.


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
