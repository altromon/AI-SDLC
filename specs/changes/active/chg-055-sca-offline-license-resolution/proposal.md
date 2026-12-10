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
    digest: sha256:7ff37ec33a14acbe9c88e39c3b32c7d6373c48dd80127968ada14791abd75311
    comment: Citación upstream
  - id: BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
    digest: sha256:bdb2501d6c256f712161be6ca84deda0606eb280db16a9109ac2195b532b38a7
    comment: Citación upstream
pdac-scope: cited
---

# Propuesta de Cambio: CHG-055-SCA-OFFLINE-LICENSE-RESOLUTION

## 1. Motivación y Alcance
Resolución offline de licencias (Python, Rust, Go, Java, .NET, Node): parseo de archivos -> CLI endurecido -> UNRESOLVED (≡ UNKNOWN). Decisión PO: se mantienen todos los CLIs de issue #161 con medidas de bloqueo (archivos bloqueantes, tabla argv/env, entorno saneado, binario del PATH del sistema). Depende de CHG-054.

## 2. Dependencias Externas Evaluadas
Ninguna nueva (solo node:child_process, node:fs, node:path; license-policy.yaml).
