---
id: BC-OPERATOR-INTERFACE
type: bounded-context
title: AI-SDLC Operator Interface Bounded Context
status: active
---

# BC-OPERATOR-INTERFACE: AI-SDLC Operator Interface Bounded Context

## Propósito

Subdominio de soporte (*Supporting Subdomain*) que actúa como la superficie de interacción primaria para ingenieros de software, Tech Leads y sistemas de integración continua (`CMP-CLI`, `@aisdlc/cli`).

## Límites

- **Dentro del límite**: Comandos CLI (`init`, `check`, `verify`, `change`, `report`, `kpi`), códigos de salida estandarizados (Exit Code 0 a 5), formateo JSON sin caracteres de escape ANSI.
- **Fuera del límite**: Motores de verificación internos (`BC-AI-SDLC-GOVERNANCE`).
