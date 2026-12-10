---
id: TERM-056-SCA-SBOM-INGESTION
type: domain-term
title: Ingesta de SBOM Pre-generado
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Mecanismo explícito (`--sbom <ruta>`) para ingerir un archivo CycloneDX 1.x JSON o SPDX 2.x JSON dentro de la raíz del proyecto como fuente complementaria de licencias etiquetadas `sbom-declared` únicamente para dependencias sin resolución local.

## Diferenciar De

Se distingue de la generación de SBOM como salida del escáner y de la resolución local offline (`TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION`), la cual siempre prevalece sobre lo declarado en el SBOM.

## Uso

Utilizado por Gate 6 (`UC-056-SCA-SBOM-INGESTION`) para auditar ecosistemas externos a partir de artefactos generados en el build sin sobrescribir evidencia local ni aceptar entradas fuera de la raíz o malformadas.
