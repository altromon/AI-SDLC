---
id: SB-055-NOMINAL-OFFLINE-RESOLUTION
type: structured-behaviour
title: Resolución offline desde metadatos locales o CLI endurecido
status: draft
illustrates:
  - UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
  - BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
covers-transition:
  lifecycle: LC-055-SCA-OFFLINE-LICENSE-LIFECYCLE
  transition: TR-055-RESOLVE-FROM-METADATA
given:
  - un proyecto con dependencias instaladas o cacheadas localmente y sin acceso a red
when: se ejecuta el escaneo SCA offline para resolver licencias
then:
  - los metadatos locales resuelven la licencia SPDX sin invocar CLIs externos
  - en ausencia de metadatos locales en un repositorio seguro el CLI endurecido resuelve la licencia sin tráfico de red
uses-terms:
  - TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
---

## Intención

[COVERS: NOMINAL]
Verifica la resolución offline ordenada (metadatos locales primero, CLI endurecido como respaldo) en los ecosistemas soportados.

## Límites

Cubre `TR-055-RESOLVE-FROM-METADATA` y `TR-055-RESOLVE-FROM-CLI` en `LC-055-SCA-OFFLINE-LICENSE-LIFECYCLE` y `FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001`.
