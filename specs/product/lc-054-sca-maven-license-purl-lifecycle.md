---
id: LC-054-SCA-MAVEN-LICENSE-PURL-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Atribución de Licencia Maven y PURL en SBOM
status: draft
subject: TERM-054-SCA-MAVEN-LICENSE-PURL
states:
  - id: SCAN-PENDING
    title: Escaneo de Dependencias Pendiente
    initial: true
  - id: ATTRIBUTION-RESOLVING
    title: Resolviendo Licencia Propia y PURL por Ecosistema
  - id: SBOM-EMITTED
    title: SBOM Emitido con Atribución Correcta
    terminal: true
  - id: ATTRIBUTION-DEGRADED
    title: Atribución Degradada con Fallback Seguro
    terminal: true
transitions:
  - id: TR-054-START-ATTRIBUTION
    title: Iniciar Resolución de Licencia Propia y PURL
    from:
      - SCAN-PENDING
    to: ATTRIBUTION-RESOLVING
    trigger: El escáner SCA analiza un pom.xml o dependencias con vulnerabilidades
  - id: TR-054-EMIT-SBOM
    title: Emitir SBOM con PURL de Ecosistema Correcto
    from:
      - ATTRIBUTION-RESOLVING
    to: SBOM-EMITTED
    trigger: Todas las dependencias tienen licencia propia o UNKNOWN y PURL de ecosistema válido
  - id: TR-054-FALLBACK-GENERIC
    title: Emitir Fallback Seguro ante Ecosistema Desconocido o Sin Fuente
    from:
      - ATTRIBUTION-RESOLVING
    to: ATTRIBUTION-DEGRADED
    trigger: Una dependencia carece de licencia propia o pertenece a un ecosistema no reconocido
---

## Propósito

Define la máquina de estados determinista para la atribución de licencias Maven y la emisión de referencias PURL en el SBOM CycloneDX (`UC-054-SCA-MAVEN-LICENSE-PURL-FIX`).

## Invariantes

Ninguna dependencia hereda la licencia del proyecto raíz ni recibe `pkg:npm` por defecto cuando pertenece a otro ecosistema o a un ecosistema desconocido.

## Semántica de Estados

- `SCAN-PENDING`: estado inicial antes de procesar el manifiesto `pom.xml` y las dependencias vulnerables.
- `ATTRIBUTION-RESOLVING`: estado intermedio donde se descarta el bloque `<licenses>` raíz y se codifica el PURL con percent-encoding por ecosistema.
- [SBOM-EMITTED -> NOMINAL]
- [ATTRIBUTION-DEGRADED -> FAIL]

## Semántica de Transiciones

- `TR-054-START-ATTRIBUTION`: `SCAN-PENDING -> ATTRIBUTION-RESOLVING` al iniciar el escaneo SCA sobre el proyecto.
- `TR-054-EMIT-SBOM`: `ATTRIBUTION-RESOLVING -> SBOM-EMITTED` cuando cada `affects[].ref` coincide con el PURL codificado del componente.
- `TR-054-FALLBACK-GENERIC`: `ATTRIBUTION-RESOLVING -> ATTRIBUTION-DEGRADED` cuando falta fuente verificable (`UNKNOWN`) o el ecosistema es desconocido (`pkg:generic` con aviso).

## Límites

Aplica al escáner Maven (`scanner.ts`) y al generador CycloneDX (`sbom.ts`) en modo offline.
