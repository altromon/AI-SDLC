---
id: FR-084-01-SB-LC-GHERKIN-COMPILER
type: functional-requirement
title: Deterministic SB and LC Sneak-Path Gherkin Compiler with Polyglot Scaffolding
status: active
derived-from:
  - UC-084-GHERKIN-SB-LC-COMPILER
  - BR-084-01-DETERMINISTIC-GHERKIN-AND-EVIDENCE-CONTRACT
verification:
  - scenario-ref: SB-084-COMPILE-AND-VERIFY-EVIDENCE
  - scenario-ref: SB-084-FAIL-1-SNEAK-PATH-AND-COMPILE-ERROR
uses-terms:
  - TERM-084-SNEAK-PATH
---


## Requirement

# FR-084-01-SB-LC-GHERKIN-COMPILER: Deterministic SB and LC Sneak-Path Gherkin Compiler with Polyglot Scaffolding

## 1. Normative Specification
1. **Deterministic `SB-*` Compilation (`gherkin.ts`)**:
   - `aisdlc gherkin extract` MUST replace literal Gherkin-block-only extraction with a deterministic compiler over PDaC `SB-*` (`structured-behaviour`) artifacts, preserving backward compatibility for legacy non-SB specs while compiling every `SB-*` directly from its structured `given[]`, `when`, `then[]`, `illustrates[]`, and `covers-transition` fields.
   - Each compiled `.feature` file MUST declare `# language: en` or `# language: es` deterministically based on the homogeneous language of the source artifact's `##` headings (`en` -> `Feature`/`Scenario`/`Given`/`When`/`Then`/`And`; `es` -> `Característica`/`Escenario`/`Dado`/`Cuando`/`Entonces`/`Y`).
   - Output bytes MUST be 100% deterministic (LF line endings, canonical Unicode code-point ordering of artifacts, tags, and rows) so repeated invocations on Windows and POSIX produce byte-identical `.feature` files.
2. **Active `LC-*` Sneak-Path `Scenario Outline` Generation**:
   - For every active `LC-*` (`domain-lifecycle`, `status: active`) artifact, `aisdlc gherkin extract` MUST compute the exact sneak-path set:
     `sneakPaths = (nonTerminalStates × distinctTriggers) \ declaredTransitions`
     where `nonTerminalStates = { s.id | s.terminal !== true }`, `distinctTriggers` are the deduplicated triggers declared across `transitions[]`, and `declaredTransitions = { (fromState, tr.trigger) | tr in transitions, fromState in tr.from }`.
   - When `sneakPaths` is non-empty, the compiler MUST emit a `Scenario Outline` (or `Esquema del escenario` for `# language: es`) tagged `@<LC-ID> @invalid @sneak-path` with a canonically sorted `Examples` (`Ejemplos`) table listing every `(state, trigger)` pair in `sneakPaths`.
3. **Polyglot Scaffolding Alignment (`gherkin-scaffold.ts`, `gherkin-auto-scaffold.ts`, `polyglot-registry.ts`)**:
   - All 5 polyglot scaffolding languages (`typescript`, `python`, `go`, `rust`, `csharp`) MUST support compiled `SB-*` scenarios and `@LC-* @invalid @sneak-path` `Scenario Outline` parameterized step placeholders (`<state>`, `<trigger>`) without generating duplicate or invalid step signatures.

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
@FR-084-01-SB-LC-GHERKIN-COMPILER @automated @regression
Feature: Deterministic SB and LC Sneak-Path Gherkin Compiler with Polyglot Scaffolding
  As a framework maintainer
  I want aisdlc gherkin extract to compile byte-identical .feature files from SB-* and active LC-* sneak paths across all 5 polyglot languages
  So that executable BDD features are generated deterministically from the product model

  @nominal
  Scenario: Compiler renders byte-identical feature files from SB-* and active LC-* sneak paths
    Given a workspace with valid "SB-*" artifacts and an active "LC-*" lifecycle defining states and transitions
    When "aisdlc gherkin extract" runs twice consecutively
    Then every compiled ".feature" file starts with "# language: en" or "# language: es"
    And each active "LC-*" produces a "@LC-* @invalid @sneak-path" Scenario Outline with the exact sorted complement "(non-terminal states x triggers) \ transitions"
    And both runs produce byte-identical LF-normalized ".feature" outputs

  @boundary
  Scenario Outline: Compiler handles language headers, empty sneak-path complements, and polyglot scaffolding deterministically
    Given a model configuration with "<model_case>"
    When "aisdlc gherkin extract" and polyglot scaffolding run for "<language>"
    Then the compiler produces "<expected_output>"

    Examples:
      | model_case                                           | language   | expected_output                                                 |
      | English SB artifact with multiple given/then clauses | typescript | "# language: en" feature with Given/And/When/Then/And clauses   |
      | Spanish SB artifact with homogeneous es headings     | python     | "# language: es" feature with Dado/Y/Cuando/Entonces/Y clauses  |
      | active LC with 2 non-terminal states and 2 triggers  | go         | "@LC-* @invalid @sneak-path" Scenario Outline with exact pairs  |
      | active LC where all non-terminal pairs are declared  | rust       | no empty sneak-path Scenario Outline emitted                    |
      | active LC with draft status                          | csharp     | draft LC excluded from active sneak-path compilation            |

  @invalid
  Scenario: Manually drifted compiled feature file fails deterministic synchronization check
    Given a compiled ".feature" file whose sneak-path Examples table has been edited manually
    When "aisdlc verify gherkin" compares disk output against compiled SB/LC bytes
    Then synchronization fails and reports the out-of-sync feature file
```

## Rationale

Compiling `.feature` files directly from structured `SB-*` and `LC-*` models eliminates manual Gherkin copy-paste drift and guarantees every active domain lifecycle's illegal state-trigger combinations are systematically covered.
