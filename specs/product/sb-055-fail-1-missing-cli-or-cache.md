---
id: SB-055-FAIL-1-MISSING-CLI-OR-CACHE
type: structured-behaviour
title: Marcado UNRESOLVED sin abortar cuando falta CLI, caché o falla la salida
status: draft
illustrates:
  - UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
  - BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
covers-transition:
  lifecycle: LC-055-SCA-OFFLINE-LICENSE-LIFECYCLE
  transition: TR-055-FAIL-CLI-OR-CACHE
given:
  - una dependencia sin metadatos locales cuyo CLI está ausente, agota timeout o devuelve salida inválida
when: el escáner SCA intenta resolver la licencia offline
then:
  - la dependencia se marca UNRESOLVED con un unresolvedReason explícito
  - el escaneo no aborta ni descarga paquetes de red ni inventa licencias
uses-terms:
  - TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
---

## Intención

[COVERS: FAIL-1]
Verifica el comportamiento fail-closed por dependencia (`UNRESOLVED` con motivo) sin abortar el escaneo completo ante ausencia de CLI, caché o timeout.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-055-SCA-OFFLINE-LICENSE-RESOLUTION` y `TR-055-FAIL-CLI-OR-CACHE`.
