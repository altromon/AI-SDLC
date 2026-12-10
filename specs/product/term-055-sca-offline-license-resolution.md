---
id: TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
type: domain-term
title: Resolución Offline de Licencias por Ecosistema
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Estrategia determinista sin acceso a red para resolver expresiones SPDX de dependencias en Python, Rust, Go, Java, .NET y Node siguiendo la prioridad: (1) metadatos locales cacheados, (2) CLI oficial local endurecido bajo `BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION`, (3) `UNRESOLVED` explícito (`≡ UNKNOWN` en Gate 6).

## Diferenciar De

Se distingue de la ingesta de SBOM pre-generados (`TERM-056-SCA-SBOM-INGESTION`), que solo rellena huecos tras la resolución local, y de las consultas de red a registros remotos.

## Uso

Ejecutado por Gate 6 durante `aisdlc verify licenses` para evaluar proyectos políglotas offline sin producir falsos `UNKNOWN` ni ejecutar configuraciones de repositorio no confiables.
