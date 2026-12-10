---
id: SB-056-FAIL-2-PATH-OUTSIDE-ROOT
type: structured-behaviour
title: Rechazo de ruta SBOM fuera de la raíz del proyecto
status: draft
illustrates:
  - UC-056-SCA-SBOM-INGESTION
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
covers-transition:
  lifecycle: LC-056-SCA-SBOM-INGESTION-LIFECYCLE
  transition: TR-056-REJECT-PATH
given:
  - una ruta --sbom que apunta fuera de la raíz del proyecto o a un archivo inexistente o no regular
when: se invoca la ingesta de SBOM en el escáner SCA
then:
  - el sistema rechaza la ruta con ERR_SBOM_PATH_OUTSIDE_ROOT o ERR_SBOM_NOT_FOUND
  - no se lee ningún archivo externo ni se emiten resultados parciales
uses-terms:
  - TERM-056-SCA-SBOM-INGESTION
---

## Intención

[COVERS: FAIL-2]
Verifica el confinamiento de rutas (`rootDir`) para impedir path traversal durante la lectura de `--sbom`.

## Límites

Cubre `[FAIL-2 -> PRE-1]` en `UC-056-SCA-SBOM-INGESTION` y `TR-056-REJECT-PATH`.
