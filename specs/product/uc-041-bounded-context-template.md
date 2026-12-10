---
id: UC-041-BOUNDED-CONTEXT-TEMPLATE
type: use-case
title: Plantilla Canónica de Bounded Context para Modelado DDD en Capa de Producto
status: active
primary-actor: ACT-TECH-LEAD
supporting-actors:
  - ACT-AI-AGENT
  - ACT-HUMAN-ENGINEER
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-041-BOUNDED-CONTEXT-TEMPLATE
---

# UC-041-BOUNDED-CONTEXT-TEMPLATE: Plantilla Canónica de Bounded Context para Modelado DDD en Capa de Producto

## Resumen

As a ACT-TECH-LEAD
I want Completar el modelado estratégico de producto bajo principios de Domain-Driven Design (DDD) en el framework AI-SDLC, proveyendo una plantilla canónica estandarizada (`templates/product/bounded-context.template.md`) con prefijo `BC-` que permita a ingenieros de producto, arquitectos y agentes autónomos formalizar los límites lingüísticos, clasificación de dominio (Core, Supporting, Generic), mapeo de contextos e invariantes de negocio de cada Bounded Context.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El framework cuenta con plantillas de producto hermanas (`actor`, `business-rule`, `journey`, `requirement`, `term`, `use-case`).
- `[PRE-2]` El comando de inicialización `aisdlc init` despliega las plantillas canónicas de producto en el repositorio destino.

## Flujo Principal

1. El usuario o agente inicializa o expande la capa de producto de un repositorio.
2. `aisdlc init` o la consulta de plantillas provee `templates/product/bounded-context.template.md`.
3. El equipo modela un Bounded Context definiendo propósito, términos de lenguaje ubicuo (`TERM-*`), componentes asociados (`CMP-*`) y relaciones de integración (Upstream/Downstream, ACL, Open Host Service).
4. El archivo generado en `product/bounded-contexts/BC-*.md` delimita unívocamente la frontera contextual del subdominio.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-041-EVALUATING -> STATE-041-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-041-BOUNDED-CONTEXT-TEMPLATE-001`.
