---
id: LC-069-LANGUAGE-AGNOSTIC-CODING-RULES-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Despliegue y Verificación Agnóstica de Reglas de Codificación
status: draft
subject: TERM-069-LANGUAGE-AGNOSTIC-CODING-RULES
states:
  - id: STACK-SCANNING
    title: Escaneando Árbol de Directorios en Busca de Stacks
    initial: true
  - id: RULES-DEPLOYING-OR-VERIFYING
    title: Desplegando o Verificando Archivos de STACK_FILE_MAP
  - id: CODING-RULES-COMPLIANT
    title: Reglas Estrictas Presentes e Intactas
    terminal: true
  - id: CODING-RULES-MISSING-BLOCKED
    title: Reglas Estrictas Ausentes Bloqueadas con [CODING-RULES-MISSING]
    terminal: true
transitions:
  - id: TR-069-DETECT-NESTED-STACKS
    title: Detectar Stacks en Subdirectorios Anidados
    from:
      - STACK-SCANNING
    to: RULES-DEPLOYING-OR-VERIFYING
    trigger: detectProjectStacks encuentra manifiestos válidos omitiendo directorios excluidos
  - id: TR-069-VERIFY-PRESENT
    title: Confirmar Presencia de Todos los Archivos de STACK_FILE_MAP
    from:
      - RULES-DEPLOYING-OR-VERIFYING
    to: CODING-RULES-COMPLIANT
    trigger: Todos los archivos requeridos por los stacks detectados existen y están intactos
  - id: TR-069-BLOCK-MISSING-RULES
    title: Emitir [CODING-RULES-MISSING] ante Archivos Faltantes
    from:
      - RULES-DEPLOYING-OR-VERIFYING
    to: CODING-RULES-MISSING-BLOCKED
    trigger: Falta en rootDir algún archivo estricto de STACK_FILE_MAP para un stack detectado
---

## Propósito

Define la máquina de estados para la detección recursiva de stacks y la verificación de presencia de reglas estrictas (`UC-069-LANGUAGE-AGNOSTIC-CODING-RULES`).

## Invariantes

Todo stack detectado en el árbol del proyecto debe contar con sus archivos de `STACK_FILE_MAP` desplegados en `rootDir` para superar `collectCodingRulesBypassViolations`.

## Semántica de Estados

- `STACK-SCANNING`: estado inicial recorriendo subdirectorios anidados sin entrar en `node_modules`, `.git`, `bin`, `obj`, `dist`, `build`, `target`, `reports` ni `templates`.
- `RULES-DEPLOYING-OR-VERIFYING`: estado intermedio de despliegue (`init`/`migrate`) o verificación (`verify friction`).
- [CODING-RULES-COMPLIANT -> NOMINAL]
- [CODING-RULES-MISSING-BLOCKED -> FAIL]

## Semántica de Transiciones

- `TR-069-DETECT-NESTED-STACKS`: `STACK-SCANNING -> RULES-DEPLOYING-OR-VERIFYING` al detectar uno o más stacks.
- `TR-069-VERIFY-PRESENT`: `RULES-DEPLOYING-OR-VERIFYING -> CODING-RULES-COMPLIANT` sin violaciones.
- `TR-069-BLOCK-MISSING-RULES`: `RULES-DEPLOYING-OR-VERIFYING -> CODING-RULES-MISSING-BLOCKED` emitiendo `[CODING-RULES-MISSING]`.

## Límites

Aplica uniformemente a todos los stacks de `VALID_CODING_RULE_STACKS`.
