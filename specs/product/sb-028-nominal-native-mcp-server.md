---
id: SB-028-NOMINAL-NATIVE-MCP-SERVER
type: structured-behaviour
title: Descubrimiento e invocación de herramientas mediante protocolo MCP
status: active
illustrates:
  - UC-028-NATIVE-MCP-SERVER
covers-transition:
  lifecycle: LC-028-NATIVE-MCP-SERVER-LIFECYCLE
  transition: TR-028-PASS
given:
  - "un cliente MCP conectado por transporte stdio al servidor nativo"
when: "el cliente solicita \"tools/list\" e invoca una herramienta de verificación"
then:
  - "el servidor devuelve el catálogo completo y el resultado estructurado de la herramienta"
uses-terms:
  - TERM-028-NATIVE-MCP-SERVER
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `UC-028-NATIVE-MCP-SERVER` y `FR-028-NATIVE-MCP-SERVER-001`.

## Límites

Cubre `TR-028-PASS` (`STATE-028-EVALUATING -> STATE-028-COMPLETED`) en `LC-028-NATIVE-MCP-SERVER-LIFECYCLE`.
