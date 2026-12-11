---
id: JRN-UAV-SURVEILLANCE
type: journey
title: Vigilancia y Monitoreo Telemétrico Continuo de Flota UAV
status: active
primary-actor: ACT-DRONE-OPERATOR
steps:
  - use-case: UC-STREAM-TELEMETRY
---

# JRN-UAV-SURVEILLANCE: Vigilancia y Monitoreo Telemétrico Continuo de Flota UAV

## Objetivo

Permitir al `ACT-DRONE-OPERATOR` supervisar de forma continua, segura y en tiempo real (< 50 ms de procesamiento en gateway) la trayectoria y parámetros cinemáticos de los `ACT-AUTONOMOUS-UAV` en misión activa.

## Pasos

1. **Autenticación mTLS y Conexión**: El UAV establece canal WSS autenticado mutuamente contra `SEC-ENC-DMZ-INGEST`.
2. **Ingestión y Validación Cinemática**: El sistema ejecuta `UC-STREAM-TELEMETRY` validando cada trama a 10 Hz conforme a `BR-TELEMETRY-VALIDITY`.
3. **Proyección Telemétrica en Tiempo Real**: El estado validado se publica en el bus de eventos cumpliendo `QR-LATENCY-REALTIME` para su visualización en consola.
