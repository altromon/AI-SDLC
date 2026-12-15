---
id: UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
type: use-case
title: Detección recursiva y cumplimiento agnóstico al lenguaje de reglas estrictas de codificación
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-069-LANGUAGE-AGNOSTIC-CODING-RULES
---

# UC-069-LANGUAGE-AGNOSTIC-CODING-RULES: Detección recursiva y cumplimiento agnóstico al lenguaje de reglas estrictas de codificación

## Resumen
As a ACT-AI-AGENT
I want que `aisdlc init`, `aisdlc migrate` y `aisdlc verify friction` detecten stacks tecnológicos en subdirectorios anidados y exijan el despliegue y cumplimiento de las reglas estrictas de `STACK_FILE_MAP`
To garantizar que ningún proyecto (monorepo o estructura anidada) omita las configuraciones estrictas de compilador/linter.

## Precondiciones
- `[PRE-1]` El repositorio ejecuta `aisdlc init`, `aisdlc migrate`, `aisdlc verify friction` o `aisdlc verify all` utilizando el catálogo canónico `STACK_FILE_MAP` y `VALID_CODING_RULE_STACKS`.

## Flujo Principal
1. `detectProjectStacks(targetDir)` recorre el árbol de directorios omitiendo carpetas ignoradas y detecta todos los stacks presentes, incluso en rutas anidadas (`STACK-SCANNING -> RULES-DEPLOYING-OR-VERIFYING`).
2. `aisdlc init` / `aisdlc migrate` despliegan en `targetDir` los archivos estrictos de `STACK_FILE_MAP` para cada stack detectado.
3. `collectCodingRulesBypassViolations(rootDir)` verifica que todos los archivos requeridos existan en `rootDir` e intactos (`RULES-DEPLOYING-OR-VERIFYING -> CODING-RULES-COMPLIANT`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si se detecta un stack soportado en el árbol del proyecto pero faltan sus archivos estrictos en `rootDir`, `collectCodingRulesBypassViolations` emite `[CODING-RULES-MISSING]` y bloquea la verificación (`CODING-RULES-MISSING-BLOCKED`).

## Restricciones No Funcionales
- **Agnóstico al Lenguaje**: Opera uniformemente sobre todos los valores de `VALID_CODING_RULE_STACKS` omitiendo directorios de build/dependencias.
