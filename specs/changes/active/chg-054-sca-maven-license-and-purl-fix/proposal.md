---
id: CHG-054-SCA-MAVEN-LICENSE-AND-PURL-FIX
type: spec-change-proposal
title: "SCA Maven license and PURL fix"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-054-SCA-MAVEN-LICENSE-PURL-FIX
    digest: sha256:6616ff3500761ce26d92df7802290c9a00d57d38f4316990b8bf71b6fa4eea3c
    comment: Citación upstream
  - id: FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001
    digest: sha256:2a69ed39684f961e72d8400bdbb695a643828319866c77006e8860f4e95c4a52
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
