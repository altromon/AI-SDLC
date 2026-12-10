---
id: TERM-TELEMETRY-FRAME
type: domain-term
title: Trama Telemétrica Geospacial UAV
status: active
defined-in: BC-TELEMETRY-INGEST
---

## Definición

Paquete estructurado emitido cada 100 ms por un `ACT-AUTONOMOUS-UAV` autenticado mediante mTLS que contiene identificador de aeronave, marca temporal, coordenadas geospaciales (latitud, longitud, altitud) y velocidad 3D.

## Diferenciar De

Se distingue del evento normalizado publicado en el topic Kafka (`telemetry.normalized.v1`), que representa únicamente tramas ya validadas contra `BR-TELEMETRY-VALIDITY`.

## Uso

Referenciado en `UC-STREAM-TELEMETRY`, `FR-TELEMETRY-STREAM-001`, `QR-LATENCY-REALTIME` y `LC-TELEMETRY-STREAM-LIFECYCLE` para garantizar semántica única de validación y latencia sub-50 ms.
