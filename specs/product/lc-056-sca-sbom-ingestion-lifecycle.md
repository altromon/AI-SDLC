---
id: LC-056-SCA-SBOM-INGESTION-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Ingesta de SBOM Pre-generado
status: draft
subject: TERM-056-SCA-SBOM-INGESTION
states:
  - id: SBOM-INPUT-RECEIVED
    title: Ruta Explícita --sbom Recibida
    initial: true
  - id: SBOM-VALIDATING
    title: Validando Confinamiento, Tamaño y Esquema JSON
  - id: SBOM-MERGING
    title: Fusionando Huecos con Precedencia Local
  - id: SBOM-INGESTED
    title: SBOM Fusionado y Auditado en Gate 6
    terminal: true
  - id: SBOM-REJECTED
    title: Ingesta Rechazada Fail-Closed
    terminal: true
transitions:
  - id: TR-056-VALIDATE-INPUT
    title: Validar Ruta y Estructura del SBOM
    from:
      - SBOM-INPUT-RECEIVED
    to: SBOM-VALIDATING
    trigger: El usuario proporciona explícitamente --sbom <ruta>
  - id: TR-056-MERGE-GAPS
    title: Extraer Componentes y Fusionar Solo Huecos
    from:
      - SBOM-VALIDATING
    to: SBOM-MERGING
    trigger: El archivo CycloneDX/SPDX reside en la raíz, cumple límites y no es vacío
  - id: TR-056-COMPLETE-INGESTION
    title: Completar Fusión sin Sobrescribir Evidencia Local
    from:
      - SBOM-MERGING
    to: SBOM-INGESTED
    trigger: Las licencias faltantes se etiquetan sbom-declared y las desconocidas quedan UNKNOWN
  - id: TR-056-REJECT-PATH
    title: Rechazar Ruta Fuera de Raíz o No Regular
    from:
      - SBOM-INPUT-RECEIVED
    to: SBOM-REJECTED
    trigger: La ruta escapa de rootDir o no es un archivo regular existente
  - id: TR-056-REJECT-INVALID
    title: Rechazar SBOM Malformado, Vacío o Fuera de Límites
    from:
      - SBOM-VALIDATING
    to: SBOM-REJECTED
    trigger: El SBOM está vacío, malformado, excede límites o contiene claves inseguras
---

## Propósito

Define la máquina de estados fail-closed para la ingesta explícita de SBOMs CycloneDX/SPDX (`UC-056-SCA-SBOM-INGESTION`).

## Invariantes

La ingesta falla cerrado sin datos parciales ante cualquier violación de ruta, formato o límite, y nunca sobrescribe una licencia ya resuelta localmente.

## Semántica de Estados

- `SBOM-INPUT-RECEIVED`: estado inicial al recibir `--sbom <ruta>`.
- `SBOM-VALIDATING`: estado intermedio de validación de tamaño (`<= 50 MiB`), profundidad JSON (`<= 64`), componentes (`<= 100 000`) y seguridad de claves.
- `SBOM-MERGING`: estado intermedio donde se rellenan únicamente huecos `UNRESOLVED` manteniendo precedencia local.
- [SBOM-INGESTED -> NOMINAL]
- [SBOM-REJECTED -> FAIL]

## Semántica de Transiciones

- `TR-056-VALIDATE-INPUT`: `SBOM-INPUT-RECEIVED -> SBOM-VALIDATING` cuando la ruta es válida dentro de la raíz.
- `TR-056-MERGE-GAPS`: `SBOM-VALIDATING -> SBOM-MERGING` tras validar formato CycloneDX 1.x o SPDX 2.x JSON.
- `TR-056-COMPLETE-INGESTION`: `SBOM-MERGING -> SBOM-INGESTED` manteniendo licencias locales intactas y normalizando `NOASSERTION`/`NONE`/`LicenseRef-*` a `UNKNOWN`.
- `TR-056-REJECT-PATH`: `SBOM-INPUT-RECEIVED -> SBOM-REJECTED` con `ERR_SBOM_PATH_OUTSIDE_ROOT` o `ERR_SBOM_NOT_FOUND`.
- `TR-056-REJECT-INVALID`: `SBOM-VALIDATING -> SBOM-REJECTED` con `ERR_SBOM_MALFORMED`, `ERR_SBOM_EMPTY`, `ERR_SBOM_LIMIT_EXCEEDED` o `ERR_SBOM_UNSAFE_KEY`.

## Límites

Aplica al comando SCA con `--sbom <ruta>` en modo offline.
