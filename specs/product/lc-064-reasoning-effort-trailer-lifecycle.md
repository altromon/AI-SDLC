---
id: LC-064-REASONING-EFFORT-TRAILER-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Captura y Telemetría del Trailer AI-Reasoning-Effort
status: draft
subject: TERM-064-REASONING-EFFORT-TRAILER
states:
  - id: EFFORT-DETECTION
    title: Detectando Nivel de Esfuerzo del Entorno o Mensaje
    initial: true
  - id: TRAILER-PARSING
    title: Normalizando y Parseando Trailers de Commit
  - id: DASHBOARD-TELEMETRY-RENDERED
    title: Telemetría por Modelo y Esfuerzo Renderizada
    terminal: true
  - id: EFFORT-UNSPECIFIED
    title: Esfuerzo Descartado o Clasificado como Unspecified
    terminal: true
transitions:
  - id: TR-064-CAPTURE-EFFORT
    title: Capturar e Inyectar Nivel de Esfuerzo Válido
    from:
      - EFFORT-DETECTION
    to: TRAILER-PARSING
    trigger: detectAuthorIdentity o prepare-commit-msg valida un nivel en {low, medium, high, max}
  - id: TR-064-RENDER-DASHBOARD
    title: Agregar y Renderizar Desglose en Dashboard HTML
    from:
      - TRAILER-PARSING
    to: DASHBOARD-TELEMETRY-RENDERED
    trigger: aggregatePrKpis y dashboard-html procesan los commits con esfuerzo normalizado
  - id: TR-064-FALLBACK-UNSPECIFIED
    title: Descartar Valor Inválido o Ausente como Unspecified
    from:
      - EFFORT-DETECTION
    to: EFFORT-UNSPECIFIED
    trigger: El esfuerzo está ausente o fuera de {low, medium, high, max}
---

## Propósito

Define la máquina de estados para la detección, normalización, inyección en Git y visualización en Dashboard del trailer `AI-Reasoning-Effort` (`UC-064-REASONING-EFFORT-TRAILER`).

## Invariantes

Solo los valores `{low, medium, high, max}` se aceptan e inyectan normalizados a minúsculas; cualquier otro valor o ausencia se trata de forma segura como `undefined` / `unspecified`.

## Semántica de Estados

- `EFFORT-DETECTION`: estado inicial al leer `AI_REASONING_EFFORT`, `ai.reasoningEffort` o `session-telemetry.json`.
- `TRAILER-PARSING`: estado intermedio donde `parseCommitTrailers` y `formatCommitTrailers` normalizan el trailer.
- [DASHBOARD-TELEMETRY-RENDERED -> NOMINAL]
- [EFFORT-UNSPECIFIED -> FAIL]

## Semántica de Transiciones

- `TR-064-CAPTURE-EFFORT`: `EFFORT-DETECTION -> TRAILER-PARSING` al validar e inyectar el trailer normalizado.
- `TR-064-RENDER-DASHBOARD`: `TRAILER-PARSING -> DASHBOARD-TELEMETRY-RENDERED` al mostrar el desglose en `reports/dashboard.html`.
- `TR-064-FALLBACK-UNSPECIFIED`: `EFFORT-DETECTION -> EFFORT-UNSPECIFIED` sin fallos ni regresión en commits históricos o valores inválidos.

## Límites

Aplica a `trailers.ts`, `agent-detector.ts`, `hook-installer.ts`, `pr-kpis.ts` y `dashboard-html.ts` sin modificar `schemas/`.
