---
id: SB-056-NOMINAL-SBOM-GAP-FILL
type: structured-behaviour
title: Fusión de SBOM válido rellenando solo huecos con precedencia local
status: draft
illustrates:
  - UC-056-SCA-SBOM-INGESTION
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
covers-transition:
  lifecycle: LC-056-SCA-SBOM-INGESTION-LIFECYCLE
  transition: TR-056-COMPLETE-INGESTION
given:
  - un SBOM CycloneDX o SPDX válido dentro de la raíz del proyecto
  - dependencias donde unas están UNRESOLVED localmente y otras ya resueltas localmente
when: se ejecuta el escaneo SCA con --sbom indicando la ruta explícita
then:
  - las dependencias UNRESOLVED adoptan la licencia del SBOM con procedencia sbom-declared
  - las dependencias ya resueltas localmente conservan su licencia local sin sobrescritura
  - los componentes sin licencia o con NOASSERTION, NONE o LicenseRef-* quedan como UNKNOWN
uses-terms:
  - TERM-056-SCA-SBOM-INGESTION
---

## Intención

[COVERS: NOMINAL]
Verifica que el SBOM explícito solo rellena huecos sin sobrescribir la resolución local ni inventar licencias.

## Límites

Cubre `TR-056-COMPLETE-INGESTION` (`SBOM-MERGING -> SBOM-INGESTED`) y `FR-056-SCA-SBOM-INGESTION-001`.
