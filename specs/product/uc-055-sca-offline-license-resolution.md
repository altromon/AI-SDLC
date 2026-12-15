---
id: UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
type: use-case
title: Resolución offline de licencias por ecosistema (Python, Rust, Go, Java, .NET, Node)
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
  - BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
uses-terms:
  - TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
---

# UC-055-SCA-OFFLINE-LICENSE-RESOLUTION: Resolución offline de licencias por ecosistema

## Resumen
As a ACT-HUMAN-ENGINEER
I want que Gate 6 resuelva licencias SPDX de proyectos Python, Rust, Go, Java, .NET y Node sin red
To auditar proyectos reales sin dependencias falsamente `UNKNOWN`.

## Precondiciones
- `[PRE-1]` Las dependencias están instaladas o cacheadas localmente en el entorno sin requerir acceso a red.

## Flujo Principal
1. El usuario ejecuta la auditoría SCA (`LOCAL-METADATA-LOOKUP`).
2. Para cada ecosistema detectado, el sistema lee metadatos locales de la dependencia (`LOCAL-METADATA-LOOKUP -> LICENSE-RESOLVED`).
3. Si faltan y no hay archivos bloqueantes, invoca el CLI local correspondiente bajo `BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION` (`LOCAL-METADATA-LOOKUP -> HARDENED-CLI-RESOLUTION -> LICENSE-RESOLVED`).
4. Normaliza a SPDX y evalúa en Gate 6 contra `license-policy.yaml`.

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si el CLI está ausente, excede timeout/tamaño, devuelve salida inválida o falta la caché, la dependencia queda `UNRESOLVED` con diagnóstico explícito sin abortar ni acceder a la red (`LICENSE-UNRESOLVED`).
- `[FAIL-2 -> BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION]` Si el repositorio contiene archivos bloqueantes (`.mvn/extensions.xml`, `Directory.Build.props`, `.pnpmfile.cjs`, `.cargo/config.toml`, etc.), el CLI se rechaza y la dependencia sin metadatos queda `UNRESOLVED` con `blocked_by_repo_config` (`LICENSE-UNRESOLVED`).

## Restricciones No Funcionales
- **Seguridad y Determinismo**: Sin shell, `cwd` acotado, timeouts `<= 10 s`, salida ordenada canónicamente y cero tráfico de red.
