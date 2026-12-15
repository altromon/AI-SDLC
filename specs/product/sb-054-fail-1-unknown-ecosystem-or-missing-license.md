---
id: SB-054-FAIL-1-UNKNOWN-ECOSYSTEM-OR-MISSING-LICENSE
type: structured-behaviour
title: Fallback seguro ante licencia ausente o ecosistema desconocido en SBOM
status: draft
illustrates:
  - UC-054-SCA-MAVEN-LICENSE-PURL-FIX
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
covers-transition:
  lifecycle: LC-054-SCA-MAVEN-LICENSE-PURL-LIFECYCLE
  transition: TR-054-FALLBACK-GENERIC
given:
  - una dependencia sin fuente de licencia verificable o con ecosistema no reconocido
when: el escáner SCA procesa la dependencia y genera el SBOM
then:
  - la dependencia sin licencia propia se reporta como UNKNOWN
  - el ecosistema desconocido usa pkg:generic con advertencia y nunca pkg:npm
uses-terms:
  - TERM-054-SCA-MAVEN-LICENSE-PURL
---

## Intención

[COVERS: FAIL-1]
Verifica que la ausencia de licencia propia o un ecosistema desconocido activan el fallback seguro (`UNKNOWN` y `pkg:generic`) sin inventar licencias ni `pkg:npm`.

## Límites

Cubre `[FAIL-1 -> PRE-1]` en `UC-054-SCA-MAVEN-LICENSE-PURL-FIX` y `TR-054-FALLBACK-GENERIC` (`ATTRIBUTION-RESOLVING -> ATTRIBUTION-DEGRADED`).
