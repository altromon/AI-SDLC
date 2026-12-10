---
id: SB-064-NOMINAL-EFFORT-TRAILER
type: structured-behaviour
title: Captura normalizada de AI-Reasoning-Effort y desglose en Dashboard
status: draft
illustrates:
  - UC-064-REASONING-EFFORT-TRAILER
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-064-REASONING-EFFORT-TRAILER-LIFECYCLE
  transition: TR-064-RENDER-DASHBOARD
given:
  - un entorno de agente con AI_REASONING_EFFORT válido o un commit con trailer AI-Reasoning-Effort insensible a mayúsculas
when: se procesa la identidad, se formatea o parsea el trailer y se genera reports/dashboard.html
then:
  - detectAuthorIdentity y parseCommitTrailers normalizan el valor a low, medium, high o max en minúsculas
  - formatCommitTrailers emite AI-Reasoning-Effort y dashboard-html renderiza el desglose por modelo y esfuerzo
uses-terms:
  - TERM-064-REASONING-EFFORT-TRAILER
---

## Intención

[COVERS: NOMINAL]
Verifica la captura agnóstica al IDE, normalización a minúsculas, formateo del trailer y renderizado del desglose en `reports/dashboard.html`.

## Límites

Cubre `TR-064-RENDER-DASHBOARD` (`TRAILER-PARSING -> DASHBOARD-TELEMETRY-RENDERED`) y `FR-064-REASONING-EFFORT-TRAILER-001`.
