---
id: LC-TELEMETRY-STREAM-LIFECYCLE
type: domain-lifecycle
title: Ciclo de Vida de Ingesta y Validación de Tramas Telemétricas UAV
status: active
subject: TERM-TELEMETRY-FRAME
states:
  - id: CONNECTION-PENDING
    title: Handshake mTLS Pendiente en Enclave DMZ
    initial: true
  - id: STREAM-AUTHENTICATED
    title: Canal WSS Autenticado Mediante mTLS
  - id: FRAME-PUBLISHED
    title: Trama Validada y Publicada en Bus de Eventos
    terminal: true
  - id: FRAME-REJECTED
    title: Trama o Conexión Rechazada por Seguridad o Cinemática
    terminal: true
transitions:
  - id: TR-TELEMETRY-HANDSHAKE
    title: Completar Handshake mTLS
    from:
      - CONNECTION-PENDING
    to: STREAM-AUTHENTICATED
    trigger: El UAV presenta certificado X.509 válido firmado por la CA de la flota con Hardware-UUID en SAN
  - id: TR-TELEMETRY-HANDSHAKE-FAIL
    title: Rechazar Handshake mTLS Inválido
    from:
      - CONNECTION-PENDING
    to: FRAME-REJECTED
    trigger: El cliente no presenta certificado o presenta un certificado inválido o de CA desconocida
  - id: TR-TELEMETRY-PUBLISH
    title: Validar y Publicar Trama Nominal
    from:
      - STREAM-AUTHENTICATED
    to: FRAME-PUBLISHED
    trigger: La trama recibida cumple BR-TELEMETRY-VALIDITY y se procesa en menos de 50 ms
  - id: TR-TELEMETRY-REJECT
    title: Descartar Trama Cinemáticamente Inválida
    from:
      - STREAM-AUTHENTICATED
    to: FRAME-REJECTED
    trigger: La trama presenta un salto cinemático imposible violando BR-TELEMETRY-VALIDITY
---

## Propósito

Define la máquina de estados determinista para la autenticación mTLS y validación cinemática de cada `TERM-TELEMETRY-FRAME` en `UC-STREAM-TELEMETRY`.

## Invariantes

Ninguna trama sin certificado mTLS válido ni ninguna trama que viole `BR-TELEMETRY-VALIDITY` puede alcanzar `FRAME-PUBLISHED`.

## Semántica de Estados

- `CONNECTION-PENDING`: estado inicial antes de completar la negociación TLS 1.3 mTLS en `SEC-ENC-DMZ-INGEST`.
- `STREAM-AUTHENTICATED`: canal WebSocket autenticado y listo para recibir tramas a 10 Hz.
- [FRAME-PUBLISHED -> NOMINAL]
- [FRAME-REJECTED -> FAIL]

## Semántica de Transiciones

- `TR-TELEMETRY-HANDSHAKE`: `CONNECTION-PENDING -> STREAM-AUTHENTICATED` cuando el certificado X.509 supera la verificación de CA y SAN.
- `TR-TELEMETRY-HANDSHAKE-FAIL`: `CONNECTION-PENDING -> FRAME-REJECTED` cuando falta certificado o falla la firma/CA/expiración/SAN.
- `TR-TELEMETRY-PUBLISH`: `STREAM-AUTHENTICATED -> FRAME-PUBLISHED` cuando la trama supera `BR-TELEMETRY-VALIDITY` en menos de 50 ms y se publica en `telemetry.normalized.v1`.
- `TR-TELEMETRY-REJECT`: `STREAM-AUTHENTICATED -> FRAME-REJECTED` cuando se detecta un salto cinemático imposible y se responde con `NACK-INVALID-KINEMATICS`.

## Límites

Aplica al gateway de ingesta perimetral (`TelemetryGateway`) y al validador cinemático (`kinematics.ts`).
