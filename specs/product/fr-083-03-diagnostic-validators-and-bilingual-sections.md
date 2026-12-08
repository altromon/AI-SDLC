---
id: FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
type: functional-requirement
title: Deterministic PRODUCT001-113 Validators with RFC 6901 Pointers and Homogeneous Bilingual Headings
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
-->
## Requirement

# FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS: Deterministic PRODUCT001-113 Validators with RFC 6901 Pointers and Homogeneous Bilingual Headings

## 1. Normative Specification
1. **Complete 50 Non-OpenSpec `PRODUCT*` Validator Suite (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`)**:
   - `@aisdlc/core` MUST implement deterministic validators and structured `Diagnostic` emission (`severity`, `code`, `message`, `file` POSIX-relative, optional `artifact`, `change`, `field`, `target`, `line`, `entry`) for all **50 non-OpenSpec `PRODUCT*` validators (`PRODUCT001`–`113` excluding OpenSpec-only `PRODUCT068`–`069`)**, with at least 1 dedicated red-to-green unit test per code:
     - Baseline, Graph & Lifecycle Errors (`14` codes): `PRODUCT001` (invalid/empty YAML or duplicate keys/aliases/anchors/merge keys), `PRODUCT002` (JSON Schema violation), `PRODUCT003` (unknown `type`), `PRODUCT004` (ID prefix mismatch), `PRODUCT005` (duplicate artifact ID or duplicate `verification[].id`), `PRODUCT006` (unknown reference ID), `PRODUCT007` (disallowed target `type` per `relationshipSpecsV2`), `PRODUCT008` (`active` -> `retired` reference), `PRODUCT009` (missing or out-of-order `##` section), `PRODUCT010` (duplicate local `LC` state/transition ID), `PRODUCT011` (`LC` transition references unknown local state), `PRODUCT012` (`LC` initial state count `!== 1`), `PRODUCT013` (`LC` terminal state used in `from`), `PRODUCT014` (`SB` `covers-transition.transition` unknown in target `LC`).
     - Change Overlay, Impact & Config Codes (`15` codes): `PRODUCT020`–`028` (`error`), `PRODUCT029` (`warning`), `PRODUCT033`–`034` (`error`), and `PRODUCT050`–`052` (`error`).
     - Citations, Consumer Scope & Evidence Codes (`11` codes): `PRODUCT042` (`error`), `PRODUCT060` (`error`), `PRODUCT061` (`warning` in raw PDaC; blocking under strict AI-SDLC gate), `PRODUCT062`–`067` (`error`), `PRODUCT080` (`error`), and `PRODUCT081` (`error`).
     - Model Quality, Change & Lifecycle Warnings (`10` codes): `PRODUCT101`, `PRODUCT103`–`107`, `PRODUCT108` (`warning` on `approved` change with list item under `Open Questions` / `Preguntas Abiertas`), and `PRODUCT111`–`113`.
2. **RFC 6901 JSON Pointer & Code-Point Diagnostic Ordering**:
   - Schema-instance diagnostics (`PRODUCT002`, `PRODUCT050`) MUST populate `field` with an RFC 6901 JSON Pointer (`""` for document root, escaping `~` as `~0` and `/` as `~1`, appending `missingProperty` or `additionalProperty` tokens to `instancePath`, collapsing multiple failed keywords at the same pointer to 1 diagnostic).
   - Diagnostics MUST be sorted deterministically by Unicode code points across `(file, line, entry, code, field, target, artifact, change)` with absent numbers sorted before present numbers.
3. **Closed Bilingual (`en` | `es`) `##` Headings Table, Fenced/Comment Stripping & `AISDLC001`**:
   - Before scanning Markdown bodies for `##` section headings (`PRODUCT009`, `AISDLC001`) or `## Open Questions` / `## Preguntas Abiertas` list items (`PRODUCT108`), the parser MUST strip fenced code blocks (```` ``` ```` and `~~~`) and HTML comments (`<!-- ... -->`) so example Markdown or commented-out prose never satisfies or corrupts structural checks (while `<!-- pdac:cite ... -->` carrier scanning for `PRODUCT062`/`PRODUCT067` continues to read raw LF lines prior to HTML-comment stripping).
   - `PRODUCT009` and `AISDLC001` MUST validate required `##` sections in exact order against the closed `en` / `es` table for all 12 Markdown kinds (`actor`, `journey`, `use-case`, `business-rule`, `domain-term`, `bounded-context`, `functional-requirement`, `quality-requirement`, `constraint`, `structured-behaviour`, `domain-lifecycle`, `product-change`) plus `security-requirement` and `privacy-requirement` (using `Requirement`/`Measurement` in `en` or `Requisito`/`Medición` in `es`):
     - `actor`: `Purpose, Goals, Responsibilities, Boundaries` | `Propósito, Objetivos, Responsabilidades, Límites`
     - `journey`: `Intended Outcome, Entry Conditions, Journey Narrative, Variants and Branches, Completion Conditions` | `Resultado Esperado, Condiciones de Entrada, Narrativa del Recorrido, Variantes y Ramificaciones, Condiciones de Finalización`
     - `use-case`: `Goal, Trigger, Preconditions, Main Flow, Alternative Flows, Failure Conditions, Postconditions` | `Objetivo, Disparador, Precondiciones, Flujo Principal, Flujos Alternativos, Condiciones de Fallo, Postcondiciones`
     - `business-rule`: `Rule, Rationale, Examples, Exceptions` | `Regla, Justificación, Ejemplos, Excepciones`
     - `domain-term`: `Definition, Distinguish From, Usage` | `Definición, Distinguir De, Uso`
     - `bounded-context`: `Responsibility, Language, Boundaries, External Relationships` | `Responsabilidad, Lenguaje, Límites, Relaciones Externas`
     - `functional-requirement`: `Requirement, Rationale` | `Requisito, Justificación`
     - `quality-requirement` / `security-requirement` / `privacy-requirement`: `Requirement, Measurement` | `Requisito, Medición`
     - `constraint`: `Constraint, Rationale, Consequences` | `Restricción, Justificación, Consecuencias`
     - `structured-behaviour`: `Intent, Boundaries` | `Intención, Límites`
     - `domain-lifecycle`: `Purpose, Invariants, State Semantics, Transition Semantics, Boundaries` | `Propósito, Invariantes, Semántica de Estados, Semántica de Transiciones, Límites`
     - `product-change`: `Problem, Intended Product Outcome, Rationale, Affected Product Areas, Open Questions, Product Acceptance, Out of Scope` | `Problema, Resultado de Producto Esperado, Justificación, Áreas de Producto Afectadas, Preguntas Abiertas, Aceptación de Producto, Fuera de Alcance`
   - Mixing `en` and `es` required headings within the same document, or authoring leading Spanish BDD keywords (`DADO`, `CUANDO`, `ENTONCES`, `Y`, `PERO` in any case) on `SB-*` `given`/`when`/`then` clauses, MUST emit `AISDLC001` (`error`).
4. **Step 5 Self-Migration**:
   - During Step 5 of `CHG-083`, this requirement MUST be migrated to `product/requirements/functional/fr-083-03-diagnostic-validators-and-bilingual-sections.md` (`type: functional-requirement`, `derived-from: [UC-083-PDAC-V03-CORE]`, `verification[].scenario-ref` citing `SB-083-*`).

## 2. Acceptance Criteria in Gherkin Format (Cucumber)

```gherkin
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
```

## Rationale

Enforces deterministic PDaC v0.3 core governance.


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Implementación verificada (TSK-083-01, TSK-083-02, TSK-083-03, TSK-083-04, TSK-083-05, TSK-083-06, TSK-083-07, TSK-083-08) | chg-083-pdac-v03-core |
