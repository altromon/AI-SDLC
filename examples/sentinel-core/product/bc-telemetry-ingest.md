---
id: BC-TELEMETRY-INGEST
type: bounded-context
title: Ingesta Telemétrica UAV en Tiempo Real
status: active
---

# BC-TELEMETRY-INGEST: Ingesta Telemétrica UAV en Tiempo Real

## Propósito

Encapsula la recepción mTLS, validación cinemática (`BR-TELEMETRY-VALIDITY`) y publicación en el bus de eventos de tramas telemétricas geospaciales enviadas por UAVs.

## Límites

- **Dentro del límite**: Autenticación mTLS perimetral (`SEC-ENC-DMZ-INGEST`), deserialización de tramas a 10 Hz y validación de coherencia física.
- **Fuera del límite**: Planificación de misiones, almacenamiento histórico de largo plazo y renderizado de mapas tácticos en el cliente.
