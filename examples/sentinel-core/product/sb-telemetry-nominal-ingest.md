---
id: SB-TELEMETRY-NOMINAL-INGEST
type: structured-behaviour
title: Recepción, validación sub-50ms y publicación nominal de telemetría UAV
status: active
illustrates:
  - UC-STREAM-TELEMETRY
  - BR-TELEMETRY-VALIDITY
covers-transition:
  lifecycle: LC-TELEMETRY-STREAM-LIFECYCLE
  transition: TR-TELEMETRY-PUBLISH
given:
  - el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando
  - el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido
  - el dron envía una trama de telemetría nominal con latitud 40.4168 longitud -3.7038 altitud 120.5 y velocidad 15.0
when: el gateway procesa la trama recibida
then:
  - la trama es validada exitosamente en menos de 50 milisegundos
  - se envía un ACK de confirmación al dron
  - se publica el evento en el topic Kafka "telemetry.normalized.v1"
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Intención

[COVERS: NOMINAL]
Verifica el camino nominal de `UC-STREAM-TELEMETRY`, `FR-TELEMETRY-STREAM-001` y `QR-LATENCY-REALTIME` cuando una trama válida supera `BR-TELEMETRY-VALIDITY` en menos de 50 ms.

## Límites

Cubre `TR-TELEMETRY-PUBLISH` (`STREAM-AUTHENTICATED -> FRAME-PUBLISHED`) en `LC-TELEMETRY-STREAM-LIFECYCLE`.
