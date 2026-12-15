---
id: UC-054-SCA-MAVEN-LICENSE-PURL-FIX
type: use-case
title: Corrección de herencia de licencia Maven y PURL por ecosistema en SBOM
status: draft
primary-actor: ACT-HUMAN-ENGINEER
supporting-actors:
  - ACT-AI-AGENT
governed-by:
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
uses-terms:
  - TERM-054-SCA-MAVEN-LICENSE-PURL
---

# UC-054-SCA-MAVEN-LICENSE-PURL-FIX: Corrección de herencia de licencia Maven y PURL por ecosistema

## Resumen
As a ACT-HUMAN-ENGINEER
I want que el escáner SCA no asigne la licencia del proyecto raíz Maven a sus dependencias y que el SBOM CycloneDX emita referencias PURL del ecosistema correcto
To obtener un Gate 6 y un SBOM fiables, sin licencias falsamente atribuidas ni vulnerabilidades apuntando a `pkg:npm` en proyectos no Node.

## Precondiciones
- `[PRE-1]` Existe un `pom.xml` con licencia en el proyecto raíz y/o dependencias de ecosistemas conocidos o desconocidos con vulnerabilidades detectadas.

## Flujo Principal
1. El usuario ejecuta la auditoría SCA sobre el proyecto (`SCAN-PENDING -> ATTRIBUTION-RESOLVING`).
2. El escáner extrae las dependencias ignorando el bloque `<licenses>` del proyecto raíz y los comentarios XML; cada dependencia obtiene licencia solo de una fuente propia (`UNKNOWN` si falta).
3. Al generar el SBOM CycloneDX, cada `vulnerabilities[].affects[].ref` coincide con el `purl` percent-encoded (`pkg:maven/...`, `pkg:pypi/...`, `pkg:cargo/...`, `pkg:golang/...`, `pkg:npm/...`) del componente afectado (`ATTRIBUTION-RESOLVING -> SBOM-EMITTED`).

## Condiciones de Fallo
- `[FAIL-1 -> PRE-1]` Si una dependencia carece de fuente de licencia verificable o pertenece a un ecosistema desconocido, se marca `UNKNOWN` y emite `pkg:generic/<name>@<version>` con advertencia, nunca heredando la licencia raíz ni usando `pkg:npm` (`ATTRIBUTION-DEGRADED`).

## Restricciones No Funcionales
- **Determinismo**: Cambio mínimo y reproducible con salida de SBOM en orden canónico.
