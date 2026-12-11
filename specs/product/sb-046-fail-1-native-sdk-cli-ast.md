---
id: SB-046-FAIL-1-NATIVE-SDK-CLI-AST
type: structured-behaviour
title: "Rechazo determinista en native-sdk-cli-ast"
status: active
illustrates:
  - UC-078-INSPECTOR-CODE-GRAPH
covers-transition:
  lifecycle: LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE
  transition: TR-078-FAIL
given:
  - "un entorno con violación determinista para FR-046-NATIVE-SDK-CLI-AST-001"
when: "se valida FR-046-NATIVE-SDK-CLI-AST-001 con entradas inválidas"
then:
  - "la validación de FR-046-NATIVE-SDK-CLI-AST-001 falla de forma determinista"
uses-terms:
  - TERM-078-INSPECTOR-CODE-GRAPH
---

## Intención

[COVERS: FAIL-1]
Verifica la condición de fallo determinista de `FR-046-NATIVE-SDK-CLI-AST-001` bajo `UC-078-INSPECTOR-CODE-GRAPH`.

## Límites

Cubre `TR-078-FAIL` en `LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE`.
