---
id: CMP-MCP-SERVER
type: component
version: 1.0.0
schema-version: '1.0'
title: Servidor Model Context Protocol (@ai-sdlc/mcp)
status: accepted
level: 2
bounded-context: AI-SDLC Agent Interface
parent-component: CMP-CORE
implementation-type: service
implements-use-cases:
  - UC-028-NATIVE-MCP-SERVER
  - UC-051-REGULATORY-COMPLIANCE-BUNDLE
  - UC-052-CLI-DOCTOR
  - UC-053-CLI-MIGRATE
  - UC-065-CODE-GRAPH-CONTEXT
  - UC-078-INSPECTOR-CODE-GRAPH
  - UC-083-PDAC-V03-CORE
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
satisfies-requirements:
  - FR-028-NATIVE-MCP-SERVER-001
  - FR-050-IDE-AGENT-TOOLS-MCP-001
  - FR-051-REGULATORY-COMPLIANCE-BUNDLE-001
  - SEC-REQ-051-TAMPER-RESISTANT-ATTESTATION-001
  - SEC-REQ-051-SENSITIVE-DATA-FILTER-001
  - SEC-REQ-051-KEYLESS-IDENTITY-VERIFICATION-001
  - FR-052-CLI-DOCTOR-001
  - SEC-REQ-052-TAMPER-RESISTANT-HOOK-VERIFICATION-001
  - SEC-REQ-052-SAFE-TOOLCHAIN-PROBE-001
  - SEC-REQ-052-NO-SECRET-LEAK-DIAGNOSTICS-001
  - SEC-REQ-052-RESILIENT-DIAGNOSTIC-TIMEOUTS-001
  - FR-053-CLI-MIGRATE-001
  - SEC-REQ-053-PATH-TRAVERSAL-DEFENSE-001
  - SEC-REQ-053-NON-DESTRUCTIVE-BACKUP-001
  - SEC-REQ-053-ATOMIC-ROLLBACK-001
  - SEC-REQ-053-POLICY-RATCHET-PRESERVATION-001
  - FR-065-CODE-GRAPH-REPO-MAP-001
  - FR-065-TASK-CONTEXT-PACKER-001
  - SEC-REQ-065-BOUNDED-GRAPH-TRAVERSAL-001
  - SEC-REQ-065-CODE-GRAPH-FS-JAIL-001
  - PRIV-REQ-065-CODE-GRAPH-DATA-MINIMIZATION-001
  - FR-078-INSPECTOR-CODE-GRAPH-001
  - FR-083-01-CLOSED-SCHEMAS-AND-QR-PARITY
  - FR-083-02-RAW-LF-DIGEST-AND-PDAC-RECITE
  - FR-083-03-DIAGNOSTIC-VALIDATORS-AND-BILINGUAL-SECTIONS
  - FR-083-04-LIFECYCLE-TOPOLOGY-TRACEABILITY-AND-ZERO-HEURISTICS
  - FR-083-05-MECHANICAL-MIGRATION-AND-SHRINK-ONLY-RATCHET
  - SEC-REQ-083-01-SAFE-YAML-FRONTMATTER-PARSING
  - SEC-REQ-083-02-RAW-LF-DIGEST-AND-EXPLICIT-RECITE-GUARD
  - SEC-REQ-083-03-SHRINK-ONLY-RATCHET-AND-FS-CONFINEMENT
  - PRIV-REQ-083-01-DIAGNOSTIC-EVIDENCE-BACKUP-MINIMIZATION
  - FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
  - FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
  - FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
  - FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
  - SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
  - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
  - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
interfaces:
  - name: Stdio MCP Protocol Interface
    protocol: IPC
supersedes: null
superseded-by: null
verification:
  - id: ARCH-VER-CMP-MCP-01
    kind: contract-test
    rule: "MCP server adapter exposes confined governance tools without coupling to @aisdlc/cli."
    verified-by-tests:
      - packages/mcp/tests/mcp-server.spec.ts
architecture-boundaries:
  source-paths:
    - packages/mcp/src/**
  forbidden-dependencies:
    - packages/cli/src/**
---








# CMP-MCP-SERVER: Servidor Model Context Protocol

## 1. Responsabilidad y Límites
Servidor conforme a la especificación Model Context Protocol (MCP) que expone las herramientas y recursos del ecosistema AI-SDLC directamente a agentes de IA integrados en IDEs (Cursor, Claude, Antigravity) vía comunicación por transporte stdio.

## 2. Diagrama de Estructura Interna (Nivel 2)
```mermaid
graph LR
    IDE[Cliente MCP / IDE] -->|stdio JSON-RPC| MCP[CMP-MCP-SERVER]
    MCP --> Tools[Tools Router]
    MCP --> Resources[Resources Router]
    Tools --> CORE[CMP-CORE]
    Resources --> CORE
```


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-091-operational-manuals-and-site | chg-091-operational-manuals-and-site |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-085-sdd-graph-mcp-migrate-agents | chg-085-sdd-graph-mcp-migrate-agents |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-083-pdac-v03-core | chg-083-pdac-v03-core |
| **1.0.0** | 2026-11-27 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-078-inspector-code-graph | chg-078-inspector-code-graph |
| **1.0.0** | 2026-11-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-053-cli-migrate | chg-053-cli-migrate |
| **1.0.0** | 2026-11-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-052-cli-doctor | chg-052-cli-doctor |
| **1.0.0** | 2026-11-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-051-regulatory-compliance-bundle | chg-051-regulatory-compliance-bundle |
