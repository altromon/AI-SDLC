---
id: FR-TELEMETRY-STREAM-001
type: functional-requirement
title: Ingesta Continua de Tramas Telemétricas UAV
status: active
derived-from:
  - UC-STREAM-TELEMETRY
  - BR-TELEMETRY-VALIDITY
verification:
  - scenario-ref: SB-TELEMETRY-NOMINAL-INGEST
  - scenario-ref: SB-TELEMETRY-FAIL-KINEMATICS
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Requisito

El sistema DEBE recibir, deserializar y validar cada `TERM-TELEMETRY-FRAME` enviado por UAVs autenticados a una frecuencia nominal de 10 Hz (1 trama cada 100 ms por aeronave), descartando tramas con saltos cinemáticos imposibles (`BR-TELEMETRY-VALIDITY`) con código `NACK-INVALID-KINEMATICS` y publicando las tramas válidas en `telemetry.normalized.v1`.

## Justificación

Mantiene la separación espacial en tiempo real y evita que tramas corruptas o manipuladas contaminen el bus de eventos de vigilancia aérea.
