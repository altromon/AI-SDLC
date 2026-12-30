---
id: CMP-CORE
type: component
version: 1.0.0
schema-version: '1.0'
title: Motor Central AI-SDLC (@ai-sdlc/core)
status: accepted
level: 1
bounded-context: AI-SDLC Governance
parent-component: null
implementation-type: dll
implements-use-cases:
  - UC-025-STRUCTURED-JSON-VERIFY
  - UC-026-AGENT-NATIVE-CONFIGS
  - UC-027-NORMALIZE-IDE-RULESETS
  - UC-029-EXPERT-USER-AGENT
  - UC-030-INIT-AGENT-SCAFFOLDING
  - UC-031-WORKFLOW-AGENT-HANDOFF
  - UC-033-ARCHITECTURE-TEMPLATES
  - UC-OBS-001
  - UC-036-QUALITY-BASELINE-RATCHET
  - UC-037-SDD-INTEGRATE-CONCURRENCY
  - UC-038-SECURITY-SUPPRESSION-AUDIT
  - UC-039-SCA-VULNERABILITY-DETECTION
  - UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
  - UC-041-BOUNDED-CONTEXT-TEMPLATE
  - UC-042-BOUNDED-CONTEXTS-AND-DOCS
  - UC-043-SARIF-SECURITY-REPORTING
  - UC-047-MCP-SERVER-HARDENING-DLP
  - UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD
  - UC-078-INSPECTOR-CODE-GRAPH
  - UC-084-GHERKIN-SB-LC-COMPILER
  - UC-085-SDD-GRAPH-MCP-MIGRATE-AGENTS
  - UC-086-MUTATION-TESTING-GATE-AND-RATCHET
  - UC-087-POLYGLOT-MUTATION-ENGINES
  - UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
  - UC-091-OPERATIONAL-MANUALS-AND-SITE
satisfies-requirements:
  - FR-025-STRUCTURED-JSON-VERIFY-001
  - FR-026-AGENT-NATIVE-CONFIGS-001
  - FR-027-NORMALIZE-IDE-RULESETS-001
  - FR-029-EXPERT-USER-AGENT-001
  - FR-030-INIT-AGENT-SCAFFOLDING-001
  - FR-031-WORKFLOW-AGENT-HANDOFF-001
  - FR-033-ARCHITECTURE-TEMPLATES-001
  - FR-009-RUNTIME-OBSERVABILITY-001
  - FR-036-QUALITY-BASELINE-RATCHET-001
  - FR-037-SDD-INTEGRATE-CONCURRENCY-001
  - FR-038-SECURITY-SUPPRESSION-AUDIT-001
  - FR-039-SCA-VULNERABILITY-DETECTION-001
  - FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001
  - FR-041-BOUNDED-CONTEXT-TEMPLATE-001
  - FR-042-BOUNDED-CONTEXTS-AND-DOCS-001
  - FR-043-SARIF-SECURITY-REPORTING-001
  - FR-044-REPRODUCIBILITY-CANONICAL-ORDERING-001
  - FR-045-PDAC-SCHEMA-FAIL-CLOSED-001
  - FR-046-NATIVE-SDK-CLI-AST-001
  - FR-047-MCP-SERVER-HARDENING-DLP-001
  - FR-050-IDE-AGENT-TOOLS-MCP-001
  - FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001
  - FR-050-IDE-AGENT-TOOLS-MCP-001
  - FR-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-001
  - FR-078-INSPECTOR-CODE-GRAPH-001
  - SEC-REQ-DETERMINISTIC-VERIFY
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
  - FR-086-01-MUTATION-TESTING-GATE-AND-RATCHET
  - FR-086-03-STRYKER-CONFIG-LICENSES-AND-CI-CACHE
  - SEC-REQ-086-01-SAFE-MUTATION-EXECUTION-AND-PATH-CONFINEMENT
  - FR-087-01-ENGINE-REPORT-NORMALIZERS-AND-PER-ENGINE-RATCHET
  - FR-087-02-ENGINE-SELECTION-EXECUTION-AND-DOCTOR
  - SEC-REQ-087-01-SAFE-POLYGLOT-RUNNER-EXECUTION-AND-CONFINEMENT
  - SEC-REQ-087-02-SAFE-POLYGLOT-REPORT-PARSING-AND-PER-ENGINE-RATCHET
  - FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
interfaces:
  - name: TypeScript API Engine
    protocol: In-Process API
supersedes: null
superseded-by: null
verification:
  - id: ARCH-VER-CMP-CORE-01
    kind: contract-test
    rule: "Core domain and verifier engine remains decoupled from CLI and MCP driving adapters."
    verified-by-tests:
      - packages/core/tests/verifiers.spec.ts
architecture-boundaries:
  source-paths:
    - packages/core/src/**
  forbidden-dependencies:
    - packages/cli/src/**
    - packages/mcp/src/**
---






# CMP-CORE: Motor Central AI-SDLC

## 1. Responsabilidad y Límites
Biblioteca central que contiene la lógica de negocio, adaptadores SDD (SpecKit, OpenSpec), motores de verificación determinista (esquemas, trazabilidad, calidad de código, gobernanza de ramas, licencias OSS, AST) y generadores de reportes.

## 2. Diagrama de Estructura Interna (Nivel 1)
```mermaid
graph TD
    CLI[CMP-CLI: @ai-sdlc/cli] --> CORE[CMP-CORE: @ai-sdlc/core]
    MCP[CMP-MCP-SERVER: @ai-sdlc/mcp] --> CORE
    CORE --> OBS[CMP-OBSERVABILITY: @ai-sdlc/observability]
    CORE --> Verifiers[Verificadores: Schemas, Traceability, Quality, Governance, Licenses]
    CORE --> Adapters[Adaptadores SDD: OpenSpec, SpecKit]
```


## Historial de Revisiones

| Versión | Fecha | Autor / Agente | Descripción del Cambio | Referencia de Cambio (Change/PR) |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-12-11 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-091-operational-manuals-and-site | chg-091-operational-manuals-and-site |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-085-sdd-graph-mcp-migrate-agents | chg-085-sdd-graph-mcp-migrate-agents |
| **1.0.0** | 2026-12-08 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-084-gherkin-sb-lc-compiler | chg-084-gherkin-sb-lc-compiler |
| **1.0.0** | 2026-11-27 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-078-inspector-code-graph | chg-078-inspector-code-graph |
| **1.0.0** | 2026-11-17 | AI-SDLC Integration Engine | Integración de incremento de entrega chg-061-increment-profile-and-semver-guard | chg-061-increment-profile-and-semver-guard |
