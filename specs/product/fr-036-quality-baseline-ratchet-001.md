---
id: FR-036-QUALITY-BASELINE-RATCHET-001
type: functional-requirement
title: Mecanismo de Baseline (quality-baseline.json) y Modo Ratchet en Quality Gate
status: active
derived-from:
  - UC-036-QUALITY-BASELINE-RATCHET
verification:
  - scenario-ref: SB-036-NOMINAL-QUALITY-BASELINE-RATCHET
  - scenario-ref: SB-036-FAIL-1-QUALITY-BASELINE-RATCHET
uses-terms:
  - TERM-036-QUALITY-BASELINE-RATCHET
---

## Requisito

El sistema DEBE proveer un mecanismo determinista de instantánea de línea base (*baseline*) y modo trinquete (*ratchet*) para la verificación de calidad estática:
1. **Comando de Actualización de Baseline (`--update-baseline`)**: Generación o actualización del archivo `quality-baseline.json` conteniendo la firma SHA-256 de cada violación (ruta relativa del archivo, nombre de función y métrica infractora), el valor medido y el umbral excedido.
2. **Modo Trinquete (`ratchet_mode: true` o `--ratchet`)**: Al ejecutar `aisdlc verify quality`, el motor debe tolerar las violaciones históricas presentes en el baseline emitiéndolas como advertencias (`toleratedViolations`), permitiendo el paso del gate en repositorios legacy.
3. **Bloqueo Inmediato de Nuevas Violaciones**: Cualquier función nueva o modificada que no figure en el baseline e infrinja los umbrales de complejidad ciclomática, cognitiva, mantenibilidad o longitud debe bloquear inmediatamente el gate (`exit code 1`).
4. **Detección de Empeoramiento de Métricas**: Si una función existente en el baseline empeora su complejidad respecto a la instantánea registrada, debe considerarse una violación activa no tolerada y bloquear el gate.
5. **Reducción de Deuda (Ratchet Down)**: Al ejecutar la actualización del baseline, las violaciones resueltas son purgadas de `quality-baseline.json`, impidiendo futuros retrocesos.

---

## Justificación

Formaliza `UC-036-QUALITY-BASELINE-RATCHET` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
