---
id: FR-056-SCA-SBOM-INGESTION-001
type: functional-requirement
title: sca-sbom-ingestion
status: draft
derived-from:
  - UC-056-SCA-SBOM-INGESTION
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
verification:
  - scenario-ref: SB-056-NOMINAL-SBOM-GAP-FILL
  - scenario-ref: SB-056-FAIL-1-INVALID-OR-EMPTY-SBOM
  - scenario-ref: SB-056-FAIL-2-PATH-OUTSIDE-ROOT
uses-terms:
  - TERM-056-SCA-SBOM-INGESTION
---

## Requisito
1. El sistema DEBE permitir ingerir SBOMs CycloneDX 1.x (JSON) y SPDX 2.x (JSON) pre-generados SOLO mediante opción CLI explícita (`--sbom <ruta>`), sin autodescubrimiento.
2. El SBOM SOLO RELLENA HUECOS: la resolución local siempre prevalece y el SBOM nunca sobrescribe una licencia resuelta localmente; las licencias aportadas por el SBOM llevan procedencia `sbom-declared`.
3. El archivo DEBE residir dentro de la raíz y validarse fail-closed (`ERR_SBOM_NOT_FOUND`, `ERR_SBOM_NOT_REGULAR_FILE`, `ERR_SBOM_PATH_OUTSIDE_ROOT`, `ERR_SBOM_TOO_LARGE`, `ERR_SBOM_MALFORMED`, `ERR_SBOM_UNSUPPORTED`, `ERR_SBOM_EMPTY`, `ERR_SBOM_LIMIT_EXCEEDED`, `ERR_SBOM_UNSAFE_KEY`) sin dependencias parciales.
4. El conjunto de componentes se verifica contra los lockfiles reportando faltantes/sobrantes ordenados canónicamente, y `NOASSERTION`, `NONE`, vacías o `LicenseRef-*` pasan a `UNKNOWN`.

## Justificación
Permite reutilizar SBOMs generados en CI para ecosistemas complejos manteniendo la integridad y precedencia de la evidencia local.
