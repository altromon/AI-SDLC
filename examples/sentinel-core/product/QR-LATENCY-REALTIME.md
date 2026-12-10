---
id: QR-LATENCY-REALTIME
type: quality-requirement
title: Latencia de Procesamiento e Ingesta Sub-50ms
status: active
quality-attribute: performance-latency
applies-to:
  - UC-STREAM-TELEMETRY
verification:
  - scenario-ref: SB-TELEMETRY-NOMINAL-INGEST
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Requisito

El 99.9% de los paquetes telemétricos (`TERM-TELEMETRY-FRAME`) recibidos en el gateway de ingesta DEBEN ser procesados, validados y enrutados hacia el bus de eventos en menos de 50 milisegundos desde su recepción.

## Justificación

Garantiza visibilidad táctica en tiempo real para el `ACT-DRONE-OPERATOR` durante maniobras a 10 Hz sin degradar la detección de conflictos.
