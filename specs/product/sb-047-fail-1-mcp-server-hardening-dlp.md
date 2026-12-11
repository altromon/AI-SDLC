---
id: SB-047-FAIL-1-MCP-SERVER-HARDENING-DLP
type: structured-behaviour
title: "Rechazo determinista en Hardening de seguridad del servidor MCP y DLP universal"
status: active
illustrates:
  - UC-047-MCP-SERVER-HARDENING-DLP
covers-transition:
  lifecycle: LC-047-MCP-SERVER-HARDENING-DLP-LIFECYCLE
  transition: TR-047-FAIL
given:
  - "un entorno con precondición incumplida o entrada inválida para UC-047-MCP-SERVER-HARDENING-DLP"
when: "se ejecuta UC-047-MCP-SERVER-HARDENING-DLP con una precondición incumplida o violación determinista"
then:
  - "la operación falla de forma determinista reportando el diagnóstico"
uses-terms:
  - TERM-047-MCP-SERVER-HARDENING-DLP
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `UC-047-MCP-SERVER-HARDENING-DLP` y `FR-047-MCP-SERVER-HARDENING-DLP-001`.

## Límites

Cubre `TR-047-FAIL` (`STATE-047-EVALUATING -> STATE-047-FAILED`) en `LC-047-MCP-SERVER-HARDENING-DLP-LIFECYCLE`.
