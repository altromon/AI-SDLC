---
id: SB-081-FAIL-1-UNIFY-YAML-FRONTMATTER-CITATIONS
type: structured-behaviour
title: "Rechazo determinista en Unify Upstream Cryptographic Citations into YAML Frontmatter"
status: active
illustrates:
  - UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
covers-transition:
  lifecycle: LC-081-UNIFY-YAML-FRONTMATTER-CITATIONS-LIFECYCLE
  transition: TR-081-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS"
when: "se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-081-UNIFY-YAML-FRONTMATTER-CITATIONS
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS` y `FR-081-UNIFY-YAML-FRONTMATTER-CITATIONS-001`.

## Límites

Cubre `TR-081-FAIL` (`STATE-081-EVALUATING -> STATE-081-FAILED`) en `LC-081-UNIFY-YAML-FRONTMATTER-CITATIONS-LIFECYCLE`.
