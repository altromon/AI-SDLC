# ==============================================================================
# AUTO-GENERADO POR AI-SDLC (Cucumber Integration)
# Origen: specs/product/FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS.md
# ID Requerimiento: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
# Versión: 0.1.0
# NO EDITAR MANUALMENTE: Cualquier cambio debe realizarse en el Markdown origen.
# ==============================================================================

@FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS @automated @regression
Feature: Deterministic PRODUCT001-113 Validators with RFC 6901 Pointers and Homogeneous Bilingual Headings
  As a developer or AI agent consuming PDaC diagnostics
  I want all 50 non-OpenSpec PRODUCT* validators with RFC 6901 JSON Pointers and fence/comment-safe homogeneous EN/ES section validation
  So that every structural, reference, citation, evidence, and bilingual defect produces a reproducible machine-readable diagnostic

  @nominal
  Scenario: Homogeneous English and homogeneous Spanish artifacts validate cleanly with deterministic code-point sorting
    Given a product model containing pure English "en" artifacts and pure Spanish "es" artifacts with all required "##" headings in exact order
    When the PDaC v0.3 validator evaluates the model and citations
    Then 0 "PRODUCT009" and 0 "AISDLC001" errors are emitted
    And diagnostics JSON output is ordered deterministically by Unicode code points

  @boundary
  Scenario Outline: RFC 6901 JSON Pointer formatting, comment/fence stripping, and bilingual heading edge cases produce exact diagnostic fields
    Given a document exhibiting "<defect_case>"
    When the PDaC v0.3 validator runs
    Then diagnostic code "<expected_code>" is emitted with field "<expected_field>"

    Examples:
      | defect_case                                                                 | expected_code | expected_field            |
      | missing required "primary-actor" property at frontmatter root               | PRODUCT002    | /primary-actor            |
      | disallowed property containing slash and tilde "a/b~c" inside states[0]     | PRODUCT002    | /states/0/a~1b~0c         |
      | required "## Rationale" placed only inside a fenced code block or HTML comment | PRODUCT009 | Rationale                 |
      | Spanish use-case with "## Objetivo" followed by English "## Trigger"        | AISDLC001     | Trigger                   |
      | structured-behaviour clause starting with "Dado un repositorio inicializado"| AISDLC001     | /given/0                  |

  @invalid
  Scenario: Broken graph references, lifecycle transition errors, malformed evidence, and carrier conflicts emit all 50 non-OpenSpec PRODUCT* codes
    Given fixtures triggering each of the 50 non-OpenSpec codes across "PRODUCT001" through "PRODUCT113" (excluding "PRODUCT068" and "PRODUCT069")
    When the unit and integration validator suite runs
    Then every single one of the 50 non-OpenSpec "PRODUCT*" codes and "AISDLC001" is asserted by a dedicated failing-to-passing test
