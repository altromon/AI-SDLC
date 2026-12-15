---
id: BC-AI-SDLC-GOVERNANCE
type: bounded-context
title: AI-SDLC Governance Bounded Context
status: active
---

# BC-AI-SDLC-GOVERNANCE: AI-SDLC Governance Bounded Context

## Propósito

Núcleo del producto (*Core Domain*) de AI-SDLC (`CMP-CORE`, `CMP-OBSERVABILITY`). Encapsula toda la lógica de negocio normativa, reglas de gobernanza algorítmica, validación criptográfica de esquemas (Draft 2020-12), auditorías deterministas de AST y verificación de seguridad shift-left.

## Límites

- **Dentro del límite**: Puertas de calidad (*Quality Gates*), Ratchet baseline, Handoffs canónicos, PDaC digests SHA-256, `BR-SPEC-TRACEABILITY-INVARIANT`.
- **Fuera del límite**: Transporte CLI (`BC-OPERATOR-INTERFACE`) y transporte MCP (`BC-AGENT-INTERFACE`).
