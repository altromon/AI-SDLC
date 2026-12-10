---
id: CHG-055-SCA-OFFLINE-LICENSE-RESOLUTION
type: spec-change-proposal
title: "SCA offline license resolution"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
    digest: sha256:035fb5b59b0b8514fa40f45996ff6e0ffc6028b05c63c2ebe75badaf6ac6c501
    comment: Citación upstream
  - id: FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001
    digest: sha256:05cb09cc27cc5d6aa5c1fda1bfd852a91e5c4adfbf93fe79a16f96801f58e1cb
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
