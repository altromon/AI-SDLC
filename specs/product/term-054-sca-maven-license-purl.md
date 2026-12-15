---
id: TERM-054-SCA-MAVEN-LICENSE-PURL
type: domain-term
title: Atribución de Licencia Maven y PURL por Ecosistema
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definición

Propiedad de trazabilidad SCA por la que cada dependencia Maven resuelve su licencia exclusivamente desde metadatos propios sin heredar `<licenses>` del `pom.xml` raíz, y cada referencia `affects[].ref` del SBOM CycloneDX refleja el `purl` codificado según su ecosistema real.

## Diferenciar De

Se distingue de la licencia declarada del proyecto raíz en `pom.xml`, que solo describe al artefacto propio del repositorio y nunca a sus dependencias transitivas o directas.

## Uso

Aplicado por el escáner SCA y el generador de SBOM CycloneDX en Gate 6 (`BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY`) para evitar falsos positivos de cumplimiento y vulnerabilidades mal enrutadas a `pkg:npm`.
