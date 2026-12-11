---
id: CHG-038-SECURITY-SUPPRESSION-AUDIT
type: spec-change-proposal
title: "security-suppression-audit"
status: draft
author: "agent-developer / human-dev"
citations:
  - id: UC-038-SECURITY-SUPPRESSION-AUDIT
    digest: sha256:be40b0c454c7053d7a399202e4715a3486995456de6d49666f3717123920aa3e
    comment: Citación de use-case (Supresiones Auditadas con Caducidad e Inventario de Excepciones de Seguridad)
  - id: FR-038-SECURITY-SUPPRESSION-AUDIT-001
    digest: sha256:8921d17b9324dbb3833942fd17bb5395116b06477298a7c254897078bf9c07ad
    comment: Citación de requirement (Validación de Supresiones Auditadas con Expiración y Generación de SUPPRESSIONS_AUDIT.md)
pdac-scope: cited
---

# Propuesta de Cambio: CHG-038-SECURITY-SUPPRESSION-AUDIT

## 1. Motivación y Alcance
Eliminar vías no reguladas de omisión en escaneos SAST y detección de credenciales. Se estandariza el formato obligatorio de comentarios de supresión inline (`ai-sdlc:allow-sast` y `ai-sdlc:allow-secret`), exigiendo justificación (`reason`), expiración (`expires="YYYY-MM-DD"`) y aprobador (`approved-by`). Se rechazan formatos informales (`nosec`) o incompletos, se bloquea el Quality Gate si la supresión está caducada, y se consolida el inventario completo en `reports/SUPPRESSIONS_AUDIT.md`.

## 2. Dependencias Externas Evaluadas
- Ninguna dependencia adicional requerida. Se emplean capacidades estándar de TypeScript / Node.js.
