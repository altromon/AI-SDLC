---
id: SB-056-FAIL-1-INVALID-OR-EMPTY-SBOM
type: structured-behaviour
title: Rechazo fail-closed de SBOM vacío, malformado o fuera de límites
status: draft
illustrates:
  - UC-056-SCA-SBOM-INGESTION
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
covers-transition:
  lifecycle: LC-056-SCA-SBOM-INGESTION-LIFECYCLE
  transition: TR-056-REJECT-INVALID
given:
  - un archivo SBOM vacío, malformado, no soportado, con claves inseguras o que supera límites de tamaño o profundidad
when: el escáner SCA intenta ingerir el SBOM
then:
  - la ingesta falla cerrado con el código ERR_SBOM_* correspondiente
  - no se reportan ni fusionan dependencias parciales
uses-terms:
  - TERM-056-SCA-SBOM-INGESTION
---

## Intención

[COVERS: FAIL-1]
Verifica el rechazo estricto de SBOMs inválidos, vacíos o inseguros sin fuga de datos parciales.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-056-SCA-SBOM-INGESTION` y `TR-056-REJECT-INVALID`.
