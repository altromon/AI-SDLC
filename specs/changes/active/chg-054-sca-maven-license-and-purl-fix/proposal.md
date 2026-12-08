---
id: CHG-054-SCA-MAVEN-LICENSE-AND-PURL-FIX
type: spec-change-proposal
title: "SCA Maven license and PURL fix"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-054-SCA-MAVEN-LICENSE-PURL-FIX
    digest: sha256:bbacf993381675f71f87c9228b4989b0a0805d5a763c2fbdc96317a8da165740
    comment: Citación upstream
  - id: FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001
    digest: sha256:4bb13d26dbb44c338bb9e2b16b70c124c3335ec29bb5c8d9d77d40456d0eae95
    comment: Citación upstream
  - id: BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
    digest: sha256:2ae441242139fa1606ec6ef914c5fadb415f7c70df723c04806daa6feefed1fb
    comment: Citación upstream
---

# Propuesta de Cambio: CHG-054-SCA-MAVEN-LICENSE-AND-PURL-FIX

## 1. Motivación y Alcance
Corregir (a) la herencia de licencia raíz de pom.xml hacia dependencias (BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY) y (b) los PURL fijados a pkg:npm en sbom.ts (componentes y affects.ref) y en los fallbacks de Trivy/Syft. Cambia la salida pública del SBOM, por lo que usa perfil standard. Componente: CMP-054-SCA-LICENSE-RESOLUTION.

## 2. Dependencias Externas Evaluadas
Ninguna nueva (license-policy.yaml). El rechazo de DOCTYPE/ENTITY en pom.xml usa un tokenizador estricto propio.
