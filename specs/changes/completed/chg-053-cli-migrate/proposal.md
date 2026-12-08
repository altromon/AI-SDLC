---
id: CHG-053-CLI-MIGRATE
type: spec-change-proposal
title: CLI Migration Tool for Schemas Templates and Policies
status: applied
author: agent-developer / human-dev
citations:
  - id: UC-053-CLI-MIGRATE
    digest: sha256:ac1a50bb8b93defdf997a9e724d59805f7546235779b29d74928023cdff9fe28
    comment: Artefacto citado en CHG-053-CLI-MIGRATE
  - id: FR-053-CLI-MIGRATE-001
    digest: sha256:b255452ecd24cfbf54f231c7c4dee4810683f9b650ba02cefa96aa5d3e0199d0
    comment: Citación de requirement (cli-migrate-lifecycle-sync)
  - id: SEC-REQ-053-PATH-TRAVERSAL-DEFENSE-001
    digest: sha256:f40acd5f14d7e817a3da3bdb07b9600025c00bf52faeb147051657b864f49867
    comment: Citación de security-requirement (Validación Estricta de Rutas y Confinamiento en Raíz de Repositorio (Path Traversal Defense))
  - id: SEC-REQ-053-NON-DESTRUCTIVE-BACKUP-001
    digest: sha256:bc474caf2763ef4ba23708ecb95ac95279a63f3e3106fac84b602643a3632d74
    comment: Citación de security-requirement (Respaldo Preventivo Criptográficamente Verificado y No Destructivo)
  - id: SEC-REQ-053-ATOMIC-ROLLBACK-001
    digest: sha256:5b93235e5cb48e4901806219cd1dac09977021ce0e341e89eddb7eca691e4c1e
    comment: Citación de security-requirement (Transaccionalidad de Migración y Rollback Automático ante Errores de Ejecución)
  - id: SEC-REQ-053-POLICY-RATCHET-PRESERVATION-001
    digest: sha256:80c85322ab4ce8743e3c4a0ec4647972db296a144f5b7e6386b75950ba005bce
    comment: Citación de security-requirement (Invariante Ratchet de No Degradación en Sincronización de Políticas de Seguridad)
---


# Propuesta de Cambio: CHG-053-CLI-MIGRATE

## 1. Motivación y Alcance
CLI Migration Tool for Schemas Templates and Policies

## 2. Dependencias Externas Evaluadas
- Lista de dependencias nuevas a incorporar y verificación de licencia según `license-policy.yaml`.
