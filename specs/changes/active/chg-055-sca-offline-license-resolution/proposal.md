---
id: CHG-055-SCA-OFFLINE-LICENSE-RESOLUTION
type: spec-change-proposal
title: "SCA offline license resolution"
status: draft
author: "agent-system-architect"
citations:
  - id: UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
    digest: sha256:31949bb5b3ea001b5b436f54d4faeb47d224b5108375c665fce766db44e56971
    comment: Citación upstream
  - id: FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001
    digest: sha256:6262cdf6b4fbd51b3e2d66551f28182154312f44112ea9df987fc95a67aae92d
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
