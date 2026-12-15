---
id: FR-069-LANGUAGE-AGNOSTIC-CODING-RULES-001
type: functional-requirement
title: language-agnostic-nested-coding-rules-detection-and-enforcement
status: draft
derived-from:
  - UC-069-LANGUAGE-AGNOSTIC-CODING-RULES
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-069-NOMINAL-NESTED-RULES-DEPLOY-VERIFY
  - scenario-ref: SB-069-FAIL-1-MISSING-CODING-RULES
uses-terms:
  - TERM-069-LANGUAGE-AGNOSTIC-CODING-RULES
---

## Requisito
1. `detectProjectStacks(targetDir)` en `packages/core/src/init/coding-rules-templates.ts` DEBE inspeccionar recursivamente subdirectorios anidados (omitiendo `node_modules`, `.git`, `bin`, `obj`, `dist`, `build`, `target`, `reports`, `templates`) para que `aisdlc init` y `aisdlc migrate` desplieguen `STACK_FILE_MAP`.
2. `collectCodingRulesBypassViolations(rootDir)` en `packages/core/src/verifiers/coding-rules-bypass.ts` DEBE verificar mediante `STACK_FILE_MAP` / `getCodingRulesFilesForStacks` que cada archivo requerido para los stacks detectados exista en `rootDir`, emitiendo `[CODING-RULES-MISSING]` cuando falte alguno.
3. Tanto la detección como la verificación DEBEN operar uniformemente sobre todos los stacks de `VALID_CODING_RULE_STACKS`.

## Justificación
Evita que repositorios con manifiestos en subdirectorios o inicializados en Fase 0 omitan las reglas estrictas de compilador y linter.
