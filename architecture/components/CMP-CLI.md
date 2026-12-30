---
id: CMP-CLI
type: component
version: 1.0.0
schema-version: '1.0'
title: Interfaz de Línea de Comandos AI-SDLC (@ai-sdlc/cli)
status: accepted
level: 2
bounded-context: AI-SDLC Operator Interface
parent-component: CMP-CORE
implementation-type: service
implements-use-cases:
  - UC-025-STRUCTURED-JSON-VERIFY
  - UC-027-ENV-OUTPUT-JSON
  - UC-030-INIT-AGENT-SCAFFOLDING
  - UC-036-QUALITY-BASELINE-RATCHET
  - UC-038-SECURITY-SUPPRESSION-AUDIT
  - UC-039-SCA-VULNERABILITY-DETECTION
  - UC-043-SARIF-SECURITY-REPORTING
  - UC-051-REGULATORY-COMPLIANCE-BUNDLE
  - UC-052-CLI-DOCTOR
  - UC-053-CLI-MIGRATE
  - UC-065-CODE-GRAPH-CONTEXT
  - UC-078-INSPECTOR-CODE-GRAPH
  - UC-083-PDAC-V03-CORE
  - UC-084-GHERKIN-SB-LC-COMPILER
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
satisfies-requirements:
  - FR-025-STRUCTURED-JSON-VERIFY-001
  - FR-027-ENV-OUTPUT-JSON-001
  - FR-030-INIT-AGENT-SCAFFOLDING-001
  - FR-036-QUALITY-BASELINE-RATCHET-001
  - FR-038-SECURITY-SUPPRESSION-AUDIT-001
  - FR-039-SCA-VULNERABILITY-DETECTION-001
  - FR-043-SARIF-SECURITY-REPORTING-001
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
  - FR-084-01-SB-LC-GHERKIN-COMPILER
  - FR-084-02-STRICT-GHERKIN-STEP-VERIFICATION
  - FR-084-03-VERIFICATION-EVIDENCE-EMISSION-AND-GATE
  - FR-084-04-ROOT-BDD-CI-WIRING
  - SEC-REQ-084-01-SAFE-GHERKIN-COMPILER-AND-POLYGLOT-REGEX-HARDENING
  - SEC-REQ-084-02-TAMPER-EVIDENT-VERIFICATION-EVIDENCE-AND-FRESHNESS-GUARD
  - SEC-REQ-084-03-SAFE-BDD-EXECUTION-AND-CI-GATE-INTEGRITY
  - PRIV-REQ-084-01-GHERKIN-EVIDENCE-AND-DIAGNOSTIC-MINIMIZATION
  - FR-085-01-SDD-INTEGRATION-SCAFFOLD-MCP-V1ALPHA2
  - FR-085-02-GRAPH-INSPECTOR-TRACEABILITY-CONTEXT-EXPORT
  - FR-085-03-AISDLC-MIGRATE-V5-AND-FIXTURES
  - FR-085-04-AGENTS-SKILLS-RULES-GUARD-V5-SYNC
  - SEC-REQ-085-01-SAFE-V5-MIGRATION-CONFINEMENT-AND-ATOMIC-RENAME
  - SEC-REQ-085-02-SDD-MCP-GRAPH-INPUT-HARDENING-AND-GUARD-INTEGRITY
  - PRIV-REQ-085-01-SDD-GRAPH-MIGRATE-GUARD-DATA-MINIMIZATION
  - FR-086-02-CLI-VERIFY-MUTATION-AND-VERIFY-ALL
  - FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
  - SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
  - FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
  - FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
  - SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
  - SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
  - FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
interfaces:
  - name: CLI Command Line Interface
    protocol: CLI
supersedes: null
superseded-by: null
verification:
  - id: ARCH-VER-CMP-CLI-01
    kind: contract-test
    rule: "CLI driving adapter routes commands to @aisdlc/core without coupling to @aisdlc/mcp."
    verified-by-tests:
      - packages/cli/tests/cli.spec.ts
architecture-boundaries:
  source-paths:
    - packages/cli/src/**
  forbidden-dependencies:
    - packages/mcp/src/**
---









# CMP-CLI: Interfaz de Línea de Comandos AI-SDLC

## 1. Responsabilidad y Límites
Punto de entrada de ejecución por consola (`aisdlc`) que orquesta los subcomandos operativos (`verify`, `report`, `sdd`, `init`), gestiona variables de entorno de formato y traduce los resultados en salidas legibles o JSON estructurado.

## 2. Diagrama de Estructura Interna (Nivel 2)
```mermaid
graph LR
    User[ACT-HUMAN-ENGINEER] -->|Comandos CLI| CLI[CMP-CLI]
    Agent[ACT-AI-AGENT] -->|Comandos CLI con --json| CLI
    CLI --> CORE[CMP-CORE]
```


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-091-operational-manuals-and-site | chg-091-operational-manuals-and-site |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-085-sdd-graph-mcp-migrate-agents | chg-085-sdd-graph-mcp-migrate-agents |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-084-gherkin-sb-lc-compiler | chg-084-gherkin-sb-lc-compiler |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-083-pdac-v03-core | chg-083-pdac-v03-core |
| **1.0.0** | 2026-11-27 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-078-inspector-code-graph | chg-078-inspector-code-graph |
| **1.0.0** | 2026-11-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-053-cli-migrate | chg-053-cli-migrate |
| **1.0.0** | 2026-11-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-052-cli-doctor | chg-052-cli-doctor |
| **1.0.0** | 2026-11-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-051-regulatory-compliance-bundle | chg-051-regulatory-compliance-bundle |
