---
id: FR-064-REASONING-EFFORT-TRAILER-001
type: functional-requirement
title: reasoning-effort-trailer-and-dashboard-telemetry
status: draft
derived-from:
  - UC-064-REASONING-EFFORT-TRAILER
  - BR-SPEC-TRACEABILITY-INVARIANT
verification:
  - scenario-ref: SB-064-NOMINAL-EFFORT-TRAILER
  - scenario-ref: SB-064-FAIL-1-INVALID-OR-MISSING-EFFORT
uses-terms:
  - TERM-064-REASONING-EFFORT-TRAILER
---

## Requisito
1. `ReasoningEffort` en `packages/core/src/git/trailers.ts` DEBE ser `'low' | 'medium' | 'high' | 'max'`; `parseCommitTrailers` y `formatCommitTrailers` DEBEN normalizar a minúsculas y descartar valores fuera del conjunto como `undefined`.
2. `detectAuthorIdentity()` en `agent-detector.ts` y `PREPARE_COMMIT_MSG_SCRIPT` en `hook-installer.ts` DEBEN resolver el esfuerzo desde `AI_REASONING_EFFORT`, `ai.reasoningEffort` o `.ai-sdlc/session-telemetry.json` e inyectar `AI-Reasoning-Effort: <level>` para autores `agent` cuando no exista ya en el mensaje.
3. `PrKpiAggregation` (`pr-kpis.ts`) y `dashboard-html.ts` DEBEN agregar y renderizar el desglose por modelo y nivel de esfuerzo (usando `unspecified` o `—` cuando falte), sin modificar `schemas/`.

## Justificación
Permite auditar el coste y rendimiento por profundidad de razonamiento de forma agnóstica al IDE y retrocompatible con el historial existente.
