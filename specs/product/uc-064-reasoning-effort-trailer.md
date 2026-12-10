---
id: UC-064-REASONING-EFFORT-TRAILER
type: use-case
title: Registro del nivel de esfuerzo de razonamiento (AI-Reasoning-Effort) en trailers Git y desglose en el Dashboard
status: draft
primary-actor: ACT-AI-AGENT
supporting-actors:
  - ACT-HUMAN-ENGINEER
  - ACT-TECH-LEAD
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-064-REASONING-EFFORT-TRAILER
---

# UC-064-REASONING-EFFORT-TRAILER: Registro del nivel de esfuerzo de razonamiento (AI-Reasoning-Effort)

## Resumen
As a ACT-AI-AGENT
I want que los commits generados por agentes IA registren de forma agnóstica al IDE el esfuerzo de razonamiento mediante el trailer Git `AI-Reasoning-Effort` (`low`, `medium`, `high`, `max`) y que el Dashboard muestre el desglose por modelo y esfuerzo
To auditar el consumo de cómputo, coste y rendimiento manteniendo compatibilidad con commits históricos.

## Precondiciones
- `[PRE-1]` El repositorio utiliza los hooks Git de AI-SDLC (`prepare-commit-msg`) o trailers explícitos en los mensajes de commit procesados por el agregador de KPIs y Dashboard.

## Flujo Principal
1. Un agente o desarrollador realiza un commit con `AI_REASONING_EFFORT` o trailer `AI-Reasoning-Effort` válido (`EFFORT-DETECTION`).
2. `detectAuthorIdentity()` y `parseCommitTrailers()` normalizan el valor a minúsculas dentro de `{low, medium, high, max}` e inyectan el trailer en `prepare-commit-msg` si el autor es `agent` (`EFFORT-DETECTION -> TRAILER-PARSING`).
3. `aggregatePrKpis()` agrupa las métricas por modelo y esfuerzo y `dashboard-html.ts` renderiza el desglose en `reports/dashboard.html` (`TRAILER-PARSING -> DASHBOARD-TELEMETRY-RENDERED`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si `AI_REASONING_EFFORT` o el trailer está ausente o contiene un valor fuera de `{low, medium, high, max}`, el valor se descarta como `undefined`, no se inyecta trailer inválido y el Dashboard clasifica el commit como `unspecified` sin errores (`EFFORT-UNSPECIFIED`).

## Restricciones No Funcionales
- **Agnóstico al IDE y Compatibilidad**: Funciona sin depender de APIs propietarias de un IDE concreto y sin modificar `schemas/`.
