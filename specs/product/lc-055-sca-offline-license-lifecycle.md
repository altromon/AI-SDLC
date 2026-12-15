---
id: LC-055-SCA-OFFLINE-LICENSE-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Resolución Offline de Licencias por Ecosistema
status: draft
subject: TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
states:
  - id: LOCAL-METADATA-LOOKUP
    title: Buscando Metadatos Locales en Caché
    initial: true
  - id: HARDENED-CLI-RESOLUTION
    title: Ejecutando CLI Oficial Endurecido Sin Red
  - id: LICENSE-RESOLVED
    title: Licencia SPDX Resuelta Offline
    terminal: true
  - id: LICENSE-UNRESOLVED
    title: Licencia Marcada como UNRESOLVED con Diagnóstico
    terminal: true
transitions:
  - id: TR-055-RESOLVE-FROM-METADATA
    title: Resolver Licencia Directamente desde Metadatos Locales
    from:
      - LOCAL-METADATA-LOOKUP
    to: LICENSE-RESOLVED
    trigger: Los metadatos locales de la dependencia declaran una expresión SPDX válida
  - id: TR-055-FALLBACK-TO-CLI
    title: Invocar CLI Oficial Endurecido ante Metadatos Ausentes
    from:
      - LOCAL-METADATA-LOOKUP
    to: HARDENED-CLI-RESOLUTION
    trigger: Faltan metadatos locales y no existen archivos bloqueantes en el repositorio
  - id: TR-055-RESOLVE-FROM-CLI
    title: Resolver Licencia desde Salida del CLI Endurecido
    from:
      - HARDENED-CLI-RESOLUTION
    to: LICENSE-RESOLVED
    trigger: El CLI local devuelve metadatos SPDX válidos dentro de los límites de tiempo y tamaño
  - id: TR-055-BLOCK-REPO-CONFIG
    title: Rechazar CLI ante Archivos Bloqueantes de Repositorio
    from:
      - LOCAL-METADATA-LOOKUP
    to: LICENSE-UNRESOLVED
    trigger: El repositorio contiene archivos de configuración bloqueantes sin metadatos locales
  - id: TR-055-FAIL-CLI-OR-CACHE
    title: Marcar UNRESOLVED ante Ausencia, Timeout o Fallo del CLI
    from:
      - HARDENED-CLI-RESOLUTION
    to: LICENSE-UNRESOLVED
    trigger: El CLI no está instalado, excede timeout/buffer o produce salida inválida
---

## Propósito

Define el flujo de estados determinista y offline para resolver licencias por ecosistema (`UC-055-SCA-OFFLINE-LICENSE-RESOLUTION`).

## Invariantes

La resolución offline nunca realiza tráfico de red, siempre prioriza metadatos locales frente a CLIs y marca `UNRESOLVED` con motivo explícito ante cualquier bloqueo o fallo.

## Semántica de Estados

- `LOCAL-METADATA-LOOKUP`: estado inicial donde se inspeccionan `.venv`, `~/.cargo`, `GOMODCACHE`, `~/.m2`, caché NuGet o `node_modules`.
- `HARDENED-CLI-RESOLUTION`: estado intermedio donde se ejecuta el CLI oficial del ecosistema sin shell y con límites acotados.
- [LICENSE-RESOLVED -> NOMINAL]
- [LICENSE-UNRESOLVED -> FAIL]

## Semántica de Transiciones

- `TR-055-RESOLVE-FROM-METADATA`: `LOCAL-METADATA-LOOKUP -> LICENSE-RESOLVED` sin invocar procesos externos.
- `TR-055-FALLBACK-TO-CLI`: `LOCAL-METADATA-LOOKUP -> HARDENED-CLI-RESOLUTION` cuando no hay metadatos locales y el repositorio es seguro.
- `TR-055-RESOLVE-FROM-CLI`: `HARDENED-CLI-RESOLUTION -> LICENSE-RESOLVED` al normalizar la salida del CLI a SPDX.
- `TR-055-BLOCK-REPO-CONFIG`: `LOCAL-METADATA-LOOKUP -> LICENSE-UNRESOLVED` con motivo `blocked_by_repo_config`.
- `TR-055-FAIL-CLI-OR-CACHE`: `HARDENED-CLI-RESOLUTION -> LICENSE-UNRESOLVED` con motivo `cli_not_installed`, `cli_timeout`, `output_too_large` o `invalid_output`.

## Límites

Aplica a los ecosistemas Python, Rust, Go, Java, .NET y Node en Gate 6.
