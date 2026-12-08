---
id: CHG-053-CLI-MIGRATE
type: spec-change-proposal
title: CLI Migration Tool for Schemas Templates and Policies
status: applied
author: agent-developer / human-dev
citations:
  - id: UC-053-CLI-MIGRATE
    digest: sha256:a76c092d8edde5f30b7e4fcdb24824791f26524ab333176ad0ef8f3587eee4b7
    comment: Artefacto citado en CHG-053-CLI-MIGRATE
  - id: FR-053-CLI-MIGRATE-001
    digest: sha256:ecfd0f1f1b21d218df2cba47c22bb8aafbf022056e61430e7b04a507efd0b393
    comment: Citación de requirement (cli-migrate-lifecycle-sync)
  - id: SEC-REQ-053-PATH-TRAVERSAL-DEFENSE-001
    digest: sha256:634bb5790560ef630919bda882d44323d0c6736c2c226307540bf4a1f46a2616
    comment: Citación de security-requirement (Validación Estricta de Rutas y Confinamiento en Raíz de Repositorio (Path Traversal Defense))
  - id: SEC-REQ-053-NON-DESTRUCTIVE-BACKUP-001
    digest: sha256:853b4eaeb5c7af0757f70fce3a0cf575d13356a9dd3f03e92027984258a716fd
    comment: Citación de security-requirement (Respaldo Preventivo Criptográficamente Verificado y No Destructivo)
  - id: SEC-REQ-053-ATOMIC-ROLLBACK-001
    digest: sha256:3dccd9506da48322442930738087e5b9ac66237bda6f9923bf382d9fd6bc0506
    comment: Citación de security-requirement (Transaccionalidad de Migración y Rollback Automático ante Errores de Ejecución)
  - id: SEC-REQ-053-POLICY-RATCHET-PRESERVATION-001
    digest: sha256:535d9597930cb822c34a281410ae7164ebdeec2140e0f6a0026163f64b0dced9
    comment: Citación de security-requirement (Invariante Ratchet de No Degradación en Sincronización de Políticas de Seguridad)
---


# Propuesta de Cambio: CHG-053-CLI-MIGRATE

## 1. Motivación y Alcance
CLI Migration Tool for Schemas Templates and Policies

## 2. Dependencias Externas Evaluadas
- Lista de dependencias nuevas a incorporar y verificación de licencia según `license-policy.yaml`.
