---
id: SB-064-FAIL-1-INVALID-OR-MISSING-EFFORT
type: structured-behaviour
title: Descarte seguro de nivel de esfuerzo inválido o ausente como unspecified
status: draft
illustrates:
  - UC-064-REASONING-EFFORT-TRAILER
  - BR-SPEC-TRACEABILITY-INVARIANT
covers-transition:
  lifecycle: LC-064-REASONING-EFFORT-TRAILER-LIFECYCLE
  transition: TR-064-FALLBACK-UNSPECIFIED
given:
  - un commit o entorno sin trailer AI-Reasoning-Effort o con un valor fuera de low, medium, high y max
when: detectAuthorIdentity, parseCommitTrailers y el generador de Dashboard procesan los metadatos
then:
  - el valor inválido se descarta como undefined y prepare-commit-msg no inyecta un trailer inválido
  - el Dashboard agrupa esos commits bajo unspecified sin errores ni alteración de totales
uses-terms:
  - TERM-064-REASONING-EFFORT-TRAILER
---

## Intención

[COVERS: FAIL-1]
Verifica el rechazo silencioso de valores inválidos y la compatibilidad hacia atrás con commits históricos sin trailer.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-064-REASONING-EFFORT-TRAILER` y `TR-064-FALLBACK-UNSPECIFIED`.
