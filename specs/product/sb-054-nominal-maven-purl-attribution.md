---
id: SB-054-NOMINAL-MAVEN-PURL-ATTRIBUTION
type: structured-behaviour
title: Atribución sin herencia raíz Maven y PURL por ecosistema en SBOM
status: draft
illustrates:
  - UC-054-SCA-MAVEN-LICENSE-PURL-FIX
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
covers-transition:
  lifecycle: LC-054-SCA-MAVEN-LICENSE-PURL-LIFECYCLE
  transition: TR-054-EMIT-SBOM
given:
  - un proyecto Maven con licencia raíz Apache-2.0 y dependencias de ecosistemas conocidos con vulnerabilidades
when: se ejecuta el escaneo SCA y se genera el SBOM CycloneDX
then:
  - ninguna dependencia hereda la licencia del proyecto raíz ni acepta comentarios XML como licencia
  - cada vulnerabilities[].affects[].ref coincide con el PURL codificado del ecosistema real del componente
uses-terms:
  - TERM-054-SCA-MAVEN-LICENSE-PURL
---

## Intención

[COVERS: NOMINAL]
Verifica que el escáner SCA no hereda `<licenses>` del `pom.xml` raíz y que el SBOM CycloneDX emite `affects[].ref` con el PURL exacto y percent-encoded de cada ecosistema.

## Límites

Cubre `TR-054-EMIT-SBOM` (`ATTRIBUTION-RESOLVING -> SBOM-EMITTED`) en `LC-054-SCA-MAVEN-LICENSE-PURL-LIFECYCLE` y `FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001`.
