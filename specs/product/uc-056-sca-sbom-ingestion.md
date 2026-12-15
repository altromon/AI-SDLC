---
id: UC-056-SCA-SBOM-INGESTION
type: use-case
title: Ingesta de SBOM CycloneDX/SPDX pre-generados como fuente de dependencias y licencias
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
uses-terms:
  - TERM-056-SCA-SBOM-INGESTION
---

# UC-056-SCA-SBOM-INGESTION: Ingesta de SBOM CycloneDX/SPDX pre-generados

## Resumen
As a ACT-HUMAN-ENGINEER
I want que Gate 6 consuma un SBOM CycloneDX o SPDX generado por el build del proyecto
To auditar dependencias y licencias de cualquier ecosistema sin reimplementar su resolución.

## Precondiciones
- `[PRE-1]` Existe un archivo SBOM JSON (CycloneDX 1.x o SPDX 2.x JSON) accesible dentro de la raíz del repositorio e indicado explícitamente mediante `--sbom <ruta>`.

## Flujo Principal
1. El usuario indica explícitamente el SBOM con la opción CLI `--sbom <ruta>` (`SBOM-INPUT-RECEIVED -> SBOM-VALIDATING`).
2. El sistema valida ruta, límites (50 MiB, 100 000 componentes, profundidad 64) y estructura, extrayendo componentes y licencias (`SBOM-VALIDATING -> SBOM-MERGING`).
3. El SBOM solo rellena huecos (`UNRESOLVED` local) etiquetados `sbom-declared`; la resolución local siempre prevalece y `NOASSERTION`/`NONE`/`LicenseRef-*` se normalizan a `UNKNOWN` (`SBOM-MERGING -> SBOM-INGESTED`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si el SBOM está vacío (`ERR_SBOM_EMPTY`), malformado, no soportado, contiene claves inseguras o excede límites, la ingesta falla cerrado sin datos parciales (`SBOM-REJECTED`).
- `[FAIL-2 -> PRE-1]` Si la ruta `--sbom` escapa de la raíz del proyecto o no corresponde a un archivo regular existente, la ingesta se rechaza fail-closed (`SBOM-REJECTED`).

## Restricciones No Funcionales
- **Seguridad y Determinismo**: 100% offline, sin autodescubrimiento, sin ejecución de código del SBOM y avisos de discrepancia contra lockfiles ordenados canónicamente.
