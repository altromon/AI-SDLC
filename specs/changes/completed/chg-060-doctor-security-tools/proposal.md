---
id: CHG-060-DOCTOR-SECURITY-TOOLS
type: spec-change-proposal
title: Doctor Diagnostics for Optional Security CLIs (Semgrep, Trivy, Gitleaks)
status: applied
author: agent-system-architect
citations:
  - id: UC-060-DOCTOR-SECURITY-TOOLS
    digest: sha256:c627fe81cf4254ad4d3003184562ae3562299eed31c18df0714214eb115ee14f
    comment: Caso de uso para diagnóstico de herramientas opcionales de seguridad en aisdlc doctor
  - id: FR-060-DOCTOR-SECURITY-TOOLS-001
    digest: sha256:ca200aa936e45f0a65f5aa39fdf74d0ea15df26cc740285d08617f01c5c136b3
    comment: Requerimiento funcional de diagnóstico no bloqueante para semgrep, trivy y gitleaks
---


# Propuesta de Cambio: CHG-060-DOCTOR-SECURITY-TOOLS

## 1. Motivación y Alcance
Extender `aisdlc doctor` (y la herramienta MCP `doctor`) con la categoría diagnóstica `'security_tools'` para inspeccionar de forma determinista, offline y segura (`shell: false`, resolución confiable en `PATH`) la disponibilidad de `semgrep`, `trivy` y `gitleaks`, reportando advertencias no bloqueantes (`warn`) con comandos canónicos de instalación reutilizados desde `TOOL_INSTALL_ALLOWLIST` cuando falten.

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia npm nueva. Solo módulos nativos de Node.js y helpers existentes en `@aisdlc/core`.
