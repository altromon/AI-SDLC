---
id: CHG-054-SCA-MAVEN-LICENSE-AND-PURL-FIX
type: spec-change-proposal
title: "SCA Maven license and PURL fix"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-054-SCA-MAVEN-LICENSE-PURL-FIX
    digest: sha256:bfa3a42825511a05fcfc628f6100414a64208a372153b09f709f6d5d06a31893
    comment: Citación upstream
  - id: FR-054-SCA-MAVEN-LICENSE-PURL-FIX-001
    digest: sha256:edbf63f5fa3ed6299550a518c050d4b0c6d978cf1c0843b0a2666b1bc4a3308d
    comment: Citación upstream
  - id: BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
    digest: sha256:7ff37ec33a14acbe9c88e39c3b32c7d6373c48dd80127968ada14791abd75311
    comment: Citación upstream
pdac-scope: cited
---

# Propuesta de Cambio: CHG-054-SCA-MAVEN-LICENSE-AND-PURL-FIX

## 1. Motivación y Alcance
Corregir (a) la herencia de licencia raíz de pom.xml hacia dependencias (BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY) y (b) los PURL fijados a pkg:npm en sbom.ts (componentes y affects.ref) y en los fallbacks de Trivy/Syft. Cambia la salida pública del SBOM, por lo que usa perfil standard. Componente: CMP-054-SCA-LICENSE-RESOLUTION.

## 2. Dependencias Externas Evaluadas
Ninguna nueva (license-policy.yaml). El rechazo de DOCTYPE/ENTITY en pom.xml usa un tokenizador estricto propio.
