---
id: SB-069-NOMINAL-NESTED-RULES-DEPLOY-VERIFY
type: structured-behaviour
title: Detección recursiva de stacks y despliegue/verificación uniforme de reglas
status: draft
illustrates:
  - UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-069-LANGUAGE-AGNOSTIC-CODING-RULES-LIFECYCLE
  transition: TR-069-VERIFY-PRESENT
given:
  - un repositorio con manifiestos anidados en subdirectorios como src/App/App.csproj y services/api/go.mod
when: se ejecutan detectProjectStacks, aisdlc init o aisdlc migrate y collectCodingRulesBypassViolations
then:
  - todos los stacks anidados son detectados y sus archivos de STACK_FILE_MAP se despliegan en rootDir
  - collectCodingRulesBypassViolations retorna cero violaciones cuando las reglas están intactas
uses-terms:
  - TERM-069-LANGUAGE-AGNOSTIC-CODING-RULES
---

## Intención

[COVERS: NOMINAL]
Verifica la detección recursiva de manifiestos anidados, despliegue en raíz y aprobación cuando todas las reglas estrictas existen.

## Límites

Cubre `TR-069-VERIFY-PRESENT` (`RULES-DEPLOYING-OR-VERIFYING -> CODING-RULES-COMPLIANT`) y `FR-069-LANGUAGE-AGNOSTIC-CODING-RULES-001`.
