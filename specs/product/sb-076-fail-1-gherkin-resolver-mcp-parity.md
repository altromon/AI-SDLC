---
id: SB-076-FAIL-1-GHERKIN-RESOLVER-MCP-PARITY
type: structured-behaviour
title: "Rechazo determinista en Gherkin Resolver Hardening and MCP Tool Parity for BDD Sync Verification"
status: active
illustrates:
  - UC-076-GHERKIN-RESOLVER-MCP-PARITY
covers-transition:
  lifecycle: LC-076-GHERKIN-RESOLVER-MCP-PARITY-LIFECYCLE
  transition: TR-076-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-076-GHERKIN-RESOLVER-MCP-PARITY"
when: "se ejecuta UC-076-GHERKIN-RESOLVER-MCP-PARITY con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-076-GHERKIN-RESOLVER-MCP-PARITY
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-076-GHERKIN-RESOLVER-MCP-PARITY` y `FR-076-GHERKIN-RESOLVER-MCP-PARITY-001`.

## Límites

Cubre `TR-076-FAIL` (`STATE-076-EVALUATING -> STATE-076-FAILED`) en `LC-076-GHERKIN-RESOLVER-MCP-PARITY-LIFECYCLE`.
