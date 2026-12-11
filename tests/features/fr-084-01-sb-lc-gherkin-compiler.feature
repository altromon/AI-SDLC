# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/fr-084-01-sb-lc-gherkin-compiler.md
# ID Requerimiento: FR-084-01-SB-LC-GHERKIN-COMPILER
# Versión: 1.0.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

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
