---
id: UC-036-QUALITY-BASELINE-RATCHET
type: use-case
title: Mecanismo de Baseline y Modo Trinquete en Quality Gate para Código Heredado
status: active
primary-actor: ACT-TECH-LEAD
supporting-actors:
  - ACT-AI-AGENT
  - ACT-HUMAN-ENGINEER
governed-by:
  - BR-SPEC-TRACEABILITY-INVARIANT
uses-terms:
  - TERM-036-QUALITY-BASELINE-RATCHET
---

# UC-036-QUALITY-BASELINE-RATCHET: Mecanismo de Baseline y Modo Trinquete en Quality Gate para Código Heredado

## Resumen

As a ACT-TECH-LEAD
I want Permitir la adopción progresiva del Quality Gate en proyectos con deuda técnica preexistente (código legacy o brownfield) sin bloquear la entrega de valor, congelando las violaciones históricas en una instantánea criptográfica (`quality-baseline.json`) y aplicando un modo trinquete (*ratchet*) que tolera la deuda heredada como advertencias pero bloquea de inmediato cualquier nueva violación introducida o empeoramiento métrico.
To garantizar trazabilidad y cumplimiento determinista en AI-SDLC.

## Precondiciones

- `[PRE-1]` El repositorio cuenta con una política declarativa `quality-policy.yaml`.
- `[PRE-2]` El CLI de AI-SDLC está disponible para ejecutar verificaciones (`aisdlc verify quality`).

## Flujo Principal

1. El equipo o agente ejecuta `aisdlc verify quality --update-baseline` para capturar la instantánea de violaciones preexistentes con sus firmas criptográficas SHA-256 en `quality-baseline.json`.
2. Durante el ciclo de integración continua (CI/CD) o auditoría local, se ejecuta la verificación de calidad en modo trinquete (`--ratchet` o `ratchet_mode: true`).
3. El motor compara las violaciones detectadas contra el baseline:
   - Las violaciones registradas en el baseline se toleran como advertencias.
   - Cualquier violación nueva o empeoramiento métrico provoca el fallo del Quality Gate con código de salida 1.
4. A medida que se refactoriza código legacy, las violaciones resueltas se consolidan a la baja en el baseline (*ratchet down*), blindando el avance y evitando regresiones.

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si no se cumplen las precondiciones o se detecta una violación determinista, el sistema rechaza la operación con código de salida no-cero (`STATE-036-EVALUATING -> STATE-036-FAILED`).

## Restricciones No Funcionales

- **Determinismo**: Ejecución reproducible y verificable mediante `FR-036-QUALITY-BASELINE-RATCHET-001`.
