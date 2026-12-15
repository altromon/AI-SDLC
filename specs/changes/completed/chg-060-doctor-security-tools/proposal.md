---
id: CHG-060-DOCTOR-SECURITY-TOOLS
type: spec-change-proposal
title: Doctor Diagnostics for Optional Security CLIs (Semgrep, Trivy, Gitleaks)
status: applied
author: agent-system-architect
citations:
  - id: UC-060-DOCTOR-SECURITY-TOOLS
    digest: sha256:2e12097d215f94b115150befd4cae6e95b602990afaead73d4f2b6bfe23e4169
    comment: Caso de uso para diagnóstico de herramientas opcionales de seguridad en aisdlc doctor
  - id: FR-060-DOCTOR-SECURITY-TOOLS-001
    digest: sha256:79dc72bbbd200e961cabe09b29cec4481653833ac10504033af1387ebbd5f5cd
    comment: Requerimiento funcional de diagnóstico no bloqueante para semgrep, trivy y gitleaks
pdac-scope: cited
---


# Propuesta de Cambio: CHG-060-DOCTOR-SECURITY-TOOLS

## 1. Motivación y Alcance
Extender `aisdlc doctor` (y la herramienta MCP `doctor`) con la categoría diagnóstica `'security_tools'` para inspeccionar de forma determinista, offline y segura (`shell: false`, resolución confiable en `PATH`) la disponibilidad de `semgrep`, `trivy` y `gitleaks`, reportando advertencias no bloqueantes (`warn`) con comandos canónicos de instalación reutilizados desde `TOOL_INSTALL_ALLOWLIST` cuando falten.

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia npm nueva. Solo módulos nativos de Node.js y helpers existentes en `@aisdlc/core`.
