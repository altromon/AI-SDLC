---
id: FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
type: requirement
title: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal
status: draft
version: 0.1.0
schema-version: '1.0'
category: functional
derives-from:
  - UC-083-PDAC-V03-CORE
  - BR-083-01-DETERMINISTIC-PDAC-CONTRACT
verifiable-by: cucumber-bdd
acceptance-format: gherkin
enforce-bdd-variants: true
cucumber-tags:
  - '@FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS'
  - '@automated'
  - '@regression'
supersedes: null
superseded-by: null
citations:
  - id: UC-083-PDAC-V03-CORE
    digest: sha256:8fdcfa4ebd3fe18b3ecd6c9a5fd6287d6e68e660d48417705e66df3a3709e1c0
  - id: BR-083-01-DETERMINISTIC-PDAC-CONTRACT
    digest: sha256:37a77221a01f6a6775f1476537e0acb2bf9ae7320d813cd86487df7b7c6d82e2
---

# FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal

## 1. Normative Specification
1. **`AISDLC002` — 4-Role `LC-*` Topology with Deterministic Terminal Polarity Tags**:
   - Every Domain Lifecycle (`LC-*`) MUST contain:
     - Exactly `1` initial state (`initial: true`, `terminal: false`/omitted),
     - At least `1` intermediate state (`initial: false`/omitted, `terminal: false`/omitted),
     - At least `2` terminal states (`terminal: true`) whose local state IDs are deterministically classified inside `## State Semantics` (or `## Semántica de Estados`) using closed `[<STATE-ID> -> NOMINAL]` and `[<STATE-ID> -> FAIL]` tags, with `>= 1` `NOMINAL` terminal and `>= 1` `FAIL` terminal, and zero unclassified `terminal: true` states.
   - Any `LC-*` violating this 4-role topology or missing polarity tags MUST emit `AISDLC002` (`error`).
2. **`AISDLC003` — `LC-*` Liveness & Zero-Deadlock Invariant**:
   - Every non-terminal state (`terminal !== true`) in `LC-*` MUST have `>= 1` outgoing transition AND a directed transition path reaching at least one `terminal: true` state (detected via reverse BFS/DFS from all `terminal: true` states). Non-terminal sinks or inescapable loops without exit to a terminal state MUST emit `AISDLC003` (`error`).
3. **`AISDLC004` — `UC-*` `[PRE-k]` & `[FAIL-j -> PRE-k | BR-*]` 1:1 Coverage**:
   - Every non-ratcheted Use Case (`UC-*`) MUST declare:
     - At least `1` numbered precondition `[PRE-k]` (`k >= 1`) under `## Preconditions` / `## Precondiciones`,
     - At least `1` structured failure condition `[FAIL-j -> <TARGET>]` under `## Failure Conditions` / `## Condiciones de Fallo` where each `<TARGET>` resolves to a declared local `PRE-k` in the same `UC-*` or to a `BR-*` listed in the `UC-*`'s `governed-by` array,
     - Active/non-retired `SB-*` (`illustrates: [UC-*]`) coverage accounting 1:1 for the nominal flow and each declared `[FAIL-j]` condition.
   - Violations on non-ratcheted `UC-*` artifacts MUST emit `AISDLC004` (`error`).
4. **`AISDLC008` — Executable `scenario-ref` Verification, `SEC-REQ`/`PRIV-REQ` = `QR` Gate & Removal of `*_KEYWORDS` Heuristics**:
   - `NOMINAL_KEYWORDS`, `BOUNDARY_KEYWORDS`, and `INVALID_KEYWORDS` regex heuristics MUST be deleted from `packages/core/src/verifiers/testing-coverage.ts`; scenario classification and requirement verification MUST rely solely on explicit tags/anchors and `verification[].scenario-ref` (`SB-*`).
   - Non-ratcheted `FR-*`, `QR-*`, `SEC-REQ-*`, and `PRIV-REQ-*` artifacts that omit `verification[].scenario-ref` (using prose-only `verification[].scenario`) or exhibit `SEC-REQ`/`PRIV-REQ` schema/section/stale-citation violations MUST emit `AISDLC008` (`error`).
5. **Step 5 Self-Migration**:
   - During Step 5 of `CHG-083`, this requirement MUST be migrated to `product/requirements/functional/fr-083-04-lifecycle-topology-traceability-and-zero-heuristics.md` (`type: functional-requirement`, `derived-from: [UC-083-PDAC-V03-CORE, BR-083-01-DETERMINISTIC-PDAC-CONTRACT]`, `verification[].scenario-ref` citing `SB-083-*`).

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS @automated @regression
Feature: Domain Lifecycle Liveness Topology, Precondition-Failure Coverage, and Heuristic Removal
  As a quality or architecture auditor
  I want deterministic AISDLC002, AISDLC003, AISDLC004, and AISDLC008 policy enforcement without regex keyword heuristics
  So that lifecycles cannot deadlock, failure conditions trace 1:1 to preconditions or business rules, and prose cannot masquerade as BDD coverage

  @nominal
  Scenario: Complete LC-*, UC-*, SB-*, FR-*, SEC-REQ-*, and PRIV-REQ-* graph passes AISDLC002-004 and AISDLC008 with zero keyword heuristics
    Given a Domain Lifecycle "LC-*" declaring 1 initial state, 1 intermediate state, "[VALIDATED -> NOMINAL]", and "[REJECTED -> FAIL]" with paths to terminals
    And a Use Case "UC-*" declaring "[PRE-1]" and "[FAIL-1 -> PRE-1]" covered 1:1 by "SB-*" scenarios
    And "FR-*", "QR-*", "SEC-REQ-*", and "PRIV-REQ-*" reference those "SB-*" artifacts via "verification[].scenario-ref"
    When the AI-SDLC policy verifier and "verifyTestingCoverage" execute
    Then 0 "AISDLC002", "AISDLC003", "AISDLC004", or "AISDLC008" errors are reported
    And "testing-coverage.ts" contains zero "*_KEYWORDS" regular-expression heuristics

  @boundary
  Scenario Outline: Policy validators pinpoint specific topological, failure-mapping, and scenario-ref boundary violations
    Given an unratcheted model fixture with "<policy_violation>"
    When the AI-SDLC policy verifier evaluates the fixture
    Then diagnostic error "<expected_aisdlc_code>" is reported

    Examples:
      | policy_violation                                                                     | expected_aisdlc_code |
      | LC with initial and 2 terminals "[OK -> NOMINAL]" / "[ERR -> FAIL]" but 0 intermediates | AISDLC002         |
      | LC with 2 terminals both annotated "[DONE -> NOMINAL]" and 0 "[... -> FAIL]" tags    | AISDLC002            |
      | LC intermediate two-state cycle A <-> B with no transition exiting to a terminal     | AISDLC003            |
      | UC "[FAIL-1 -> BR-999]" referencing a BR-* absent from UC "governed-by"              | AISDLC004            |
      | unratcheted SEC-REQ-* using inline prose "verification[].scenario" instead of SB ref | AISDLC008            |

  @invalid
  Scenario: Scenario names containing words like "happy", "edge", or "error" no longer satisfy variant checks without explicit tags or SB coverage
    Given a test feature whose scenario headers contain "happy", "limit", and "error" prose without explicit tags or "SB-*" references
    When "verifyTestingCoverage" audits variant and requirement coverage
    Then prose keyword matching does not classify or pass untagged scenarios
```
