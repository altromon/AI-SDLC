---
id: CHG-052-CLI-DOCTOR
type: spec-change-proposal
title: CLI Doctor Environment Health Diagnostics
status: applied
author: agent-developer / human-dev
citations:
  - id: UC-052-CLI-DOCTOR
    digest: sha256:df7a4c624b1049b6771bca481bbaac163a3cb2fd74775f79c3b56323fc2a6b0d
    comment: Artefacto citado en CHG-052-CLI-DOCTOR
  - id: FR-052-CLI-DOCTOR-001
    digest: sha256:23714826845e27eda5a0fa417c8f976fb8342a5bcd5e77707337dd0fc29b4ff4
    comment: Citación de requirement (cli-doctor-health-check)
  - id: SEC-REQ-052-TAMPER-RESISTANT-HOOK-VERIFICATION-001
    digest: sha256:a0a429a8d90fa1e70ed597482e64e81d271474b0a94993ea80a6b1824aa5af9c
    comment: Citación de security-requirement (Verificación de Integridad y Detección de Suplantación en Git Hooks)
  - id: SEC-REQ-052-SAFE-TOOLCHAIN-PROBE-001
    digest: sha256:413fff0c55ec7d9b8eb379ea6d4c8eeb966373cf3aea52bba312487c39e554e9
    comment: Citación de security-requirement (Invocación Segura de Procesos de Sondeo de Toolchains sin Shell Intermedio)
  - id: SEC-REQ-052-NO-SECRET-LEAK-DIAGNOSTICS-001
    digest: sha256:b46a90b639210f1891df9f17222fce750353d7f23acd2825f0de37dfc0563a87
    comment: Citación de security-requirement (Prevención de Fuga de Secretos y Enmascaramiento de Tokens en Diagnósticos)
  - id: SEC-REQ-052-RESILIENT-DIAGNOSTIC-TIMEOUTS-001
    digest: sha256:eae5bb9894b9681d454630b54f115502778becba4bb2887e75388757bfb8aa4f
    comment: Citación de security-requirement (Delimitación Estricta de Timeouts en Sondas de Red y Resiliencia Anti-DoS)
---


# Propuesta de Cambio: CHG-052-CLI-DOCTOR

## 1. Motivación y Alcance
CLI Doctor Environment Health Diagnostics (`aisdlc doctor` y MCP `doctor`) para evaluación determinista y antimanipulación de la salud del entorno de trabajo, hooks de Git, seguridad de ramas, esquemas JSON y preparación para firma criptográfica.

## 2. Dependencias Externas Evaluadas
- Lista de dependencias nuevas a incorporar y verificación de licencia según `license-policy.yaml`:
  - No se requieren librerías externas adicionales. Se emplean APIs estándar de Node.js (`node:child_process`, `node:fs`, `node:path`, `node:crypto`) conformes con las políticas permisivas de `license-policy.yaml`.
