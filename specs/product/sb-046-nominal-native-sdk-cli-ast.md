---
id: SB-046-NOMINAL-NATIVE-SDK-CLI-AST
type: structured-behaviour
title: "Ejecución nominal conforme de native-sdk-cli-ast"
status: active
illustrates:
  - UC-078-INSPECTOR-CODE-GRAPH
covers-transition:
  lifecycle: LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE
  transition: TR-078-PASS
given:
  - "un repositorio y entorno conformes para FR-046-NATIVE-SDK-CLI-AST-001"
when: "se valida FR-046-NATIVE-SDK-CLI-AST-001 con artefactos conformes"
then:
  - "la validación de FR-046-NATIVE-SDK-CLI-AST-001 finaliza con éxito"
uses-terms:
  - TERM-078-INSPECTOR-CODE-GRAPH
---

## Intención

[COVERS: NOMINAL]
Verifica el flujo nominal de `FR-046-NATIVE-SDK-CLI-AST-001` bajo `UC-078-INSPECTOR-CODE-GRAPH`.

## Límites

Cubre `TR-078-PASS` en `LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE`.
