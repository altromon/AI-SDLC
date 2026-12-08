---
id: CHG-055-SCA-OFFLINE-LICENSE-RESOLUTION
type: spec-change-proposal
title: "SCA offline license resolution"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
    digest: sha256:2590881b0bc83e45c3b5b06c29912fc5a891037c4205c4eedf407c2fd9d38237
    comment: Citación upstream
  - id: FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001
    digest: sha256:3c5d2e59cbeec0bac5bd87a94595bff7a3c5c3789943fd2b582b836997942562
    comment: Citación upstream
  - id: BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
    digest: sha256:2ae441242139fa1606ec6ef914c5fadb415f7c70df723c04806daa6feefed1fb
    comment: Citación upstream
  - id: BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
    digest: sha256:9a3382d1757d7c51cc6a55d9a1c61bea97768376fdc2cf00005e7cd038c85774
    comment: Citación upstream
---

# Propuesta de Cambio: CHG-055-SCA-OFFLINE-LICENSE-RESOLUTION

## 1. Motivación y Alcance
Resolución offline de licencias (Python, Rust, Go, Java, .NET, Node): parseo de archivos -> CLI endurecido -> UNRESOLVED (≡ UNKNOWN). Decisión PO: se mantienen todos los CLIs de issue #161 con medidas de bloqueo (archivos bloqueantes, tabla argv/env, entorno saneado, binario del PATH del sistema). Depende de CHG-054.

## 2. Dependencias Externas Evaluadas
Ninguna nueva (solo node:child_process, node:fs, node:path; license-policy.yaml).
