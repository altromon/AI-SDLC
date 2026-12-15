---
id: SB-055-FAIL-2-BLOCKED-REPO-CONFIG
type: structured-behaviour
title: Rechazo de CLI ante archivos de configuración bloqueantes en el repositorio
status: draft
illustrates:
  - UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
  - BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
covers-transition:
  lifecycle: LC-055-SCA-OFFLINE-LICENSE-LIFECYCLE
  transition: TR-055-BLOCK-REPO-CONFIG
given:
  - un repositorio con archivos bloqueantes como .mvn/extensions.xml, .pnpmfile.cjs o .cargo/config.toml
when: el escáner SCA evalúa la resolución por CLI
then:
  - el CLI externo es rechazado sin ejecutarse
  - la dependencia sin metadatos locales queda UNRESOLVED con motivo blocked_by_repo_config
uses-terms:
  - TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
---

## Intención

[COVERS: FAIL-2]
Verifica que la presencia de archivos de configuración de repositorio potencialmente ejecutables bloquea la invocación del CLI externo.

## Límites

Cubre `[FAIL-2 -> BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION]` en `UC-055-SCA-OFFLINE-LICENSE-RESOLUTION` y `TR-055-BLOCK-REPO-CONFIG`.
