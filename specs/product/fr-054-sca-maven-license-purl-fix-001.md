---
id: FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001
type: functional-requirement
title: sca-maven-license-and-sbom-purl-fix
status: draft
derived-from:
  - UC-054-SCA-MAVEN-LICENSE-PURL-FIX
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
verification:
  - scenario-ref: SB-054-NOMINAL-MAVEN-PURL-ATTRIBUTION
  - scenario-ref: SB-054-FAIL-1-UNKNOWN-ECOSYSTEM-OR-MISSING-LICENSE
uses-terms:
  - TERM-054-SCA-MAVEN-LICENSE-PURL
---

## Requisito
1. El escáner SCA NO DEBE asignar la licencia del proyecto raíz de un `pom.xml` a ninguna dependencia; sin fuente propia verificable, la licencia es `UNKNOWN` (`BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY`). Licencias en comentarios XML NO se aceptan como fuente.
2. El SBOM CycloneDX DEBE emitir el `purl` del componente y `vulnerabilities[].affects[].ref` con el tipo del ecosistema real (`pkg:npm`, `pkg:pypi`, `pkg:maven`, `pkg:cargo`, `pkg:golang`, `pkg:nuget`), con `ref == purl` del componente. `ScaVulnerability` DEBE portar `ecosystem` (y `purl` si el origen lo aporta).
3. Percent-encoding PURL: nombre, namespace y versión codifican todo carácter fuera de `[A-Za-z0-9.\-_~]` (p. ej. `@scope/pkg` -> `pkg:npm/%40scope/pkg@1.0.0`; `+` -> `%2B`).
4. Ecosistema desconocido -> `pkg:generic/<name>@<version>` y se emite un aviso; NUNCA `pkg:npm` por defecto.

## Justificación
Evita falsos positivos de cumplimiento de licencias por herencia del `pom.xml` raíz y garantiza la integridad de referencias PURL en los reportes CycloneDX.
