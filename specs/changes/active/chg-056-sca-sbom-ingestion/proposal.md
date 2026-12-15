---
id: CHG-056-SCA-SBOM-INGESTION
type: spec-change-proposal
title: "SCA SBOM ingestion"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-056-SCA-SBOM-INGESTION
    digest: sha256:6f147bcec139f145e0f53521ccfbdd80054491a8c94fc8f3f8cddaf0f2eb4538
    comment: Citación upstream
  - id: FR-056-SCA-SBOM-INGESTION-001
    digest: sha256:85dfe7e81ff0e354cb8757d4f331ad23b482bd0c72a3a0c213f7f8f288537048
    comment: Citación upstream
  - id: BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
    digest: sha256:7ff37ec33a14acbe9c88e39c3b32c7d6373c48dd80127968ada14791abd75311
    comment: Citación upstream
pdac-scope: cited
---

# Propuesta de Cambio: CHG-056-SCA-SBOM-INGESTION

## 1. Motivación y Alcance
Ingesta explícita (--sbom) de SBOM CycloneDX/SPDX JSON que solo rellena huecos de licencia (la resolución local siempre gana; procedencia sbom-declared), con verificación cruzada contra lockfiles. Independiente de CHG-054/055. OSV fuera de alcance (#194).

## 2. Dependencias Externas Evaluadas
Ninguna nueva (license-policy.yaml): JSON nativo, sin parser XML.
