---
id: CHG-052-CLI-DOCTOR
type: spec-change-proposal
title: CLI Doctor Environment Health Diagnostics
status: applied
author: agent-developer / human-dev
citations:
  - id: UC-052-CLI-DOCTOR
    digest: sha256:d595e39f52f348d1d2de3b89da0a9a7b5abc62c038180579db5306d88681bfd6
    comment: Artefacto citado en CHG-052-CLI-DOCTOR
  - id: FR-052-CLI-DOCTOR-001
    digest: sha256:9471921357e990c129b29d191c3d62cd24ff29e8fbce9420eba5210d4e19c289
    comment: Citación de requirement (cli-doctor-health-check)
  - id: SEC-REQ-052-TAMPER-RESISTANT-HOOK-VERIFICATION-001
    digest: sha256:fc6e3dc7fc37d5953e7e74c004a75de93db96b1da4cf810ffe447ec6f69d0ee9
    comment: Citación de security-requirement (Verificación de Integridad y Detección de Suplantación en Git Hooks)
  - id: SEC-REQ-052-SAFE-TOOLCHAIN-PROBE-001
    digest: sha256:9ff5c4d07ee0fc353119b747554765dd0a40337459025f9a035d1c974d073fa7
    comment: Citación de security-requirement (Invocación Segura de Procesos de Sondeo de Toolchains sin Shell Intermedio)
  - id: SEC-REQ-052-NO-SECRET-LEAK-DIAGNOSTICS-001
    digest: sha256:9c87b0c7190929128e5a87e9910a623025b9ac5e590e5ee588d6a0e3fd7a19d7
    comment: Citación de security-requirement (Prevención de Fuga de Secretos y Enmascaramiento de Tokens en Diagnósticos)
  - id: SEC-REQ-052-RESILIENT-DIAGNOSTIC-TIMEOUTS-001
    digest: sha256:6b8ada7f0c7113230a7893abe3a7868f5d3275742ad21c775b9437e0002afd50
    comment: Citación de security-requirement (Delimitación Estricta de Timeouts en Sondas de Red y Resiliencia Anti-DoS)
---


# Propuesta de Cambio: CHG-052-CLI-DOCTOR

## 1. Motivación y Alcance
CLI Doctor Environment Health Diagnostics (`aisdlc doctor` y MCP `doctor`) para evaluación determinista y antimanipulación de la salud del entorno de trabajo, hooks de Git, seguridad de ramas, esquemas JSON y preparación para firma criptográfica.

## 2. Dependencias Externas Evaluadas
- Lista de dependencias nuevas a incorporar y verificación de licencia según `license-policy.yaml`:
  - No se requieren librerías externas adicionales. Se emplean APIs estándar de Node.js (`node:child_process`, `node:fs`, `node:path`, `node:crypto`) conformes con las políticas permisivas de `license-policy.yaml`.
