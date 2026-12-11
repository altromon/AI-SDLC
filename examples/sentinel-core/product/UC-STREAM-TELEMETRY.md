---
id: UC-STREAM-TELEMETRY
type: use-case
title: Transmisión y Procesamiento de Telemetría en Tiempo Real
status: active
primary-actor: ACT-AUTONOMOUS-UAV
supporting-actors:
  - ACT-DRONE-OPERATOR
bounded-context: BC-TELEMETRY-INGEST
governed-by:
  - BR-TELEMETRY-VALIDITY
uses-terms:
  - TERM-TELEMETRY-FRAME
---

# UC-STREAM-TELEMETRY: Transmisión y Procesamiento de Telemetría

## Resumen

As a ACT-AUTONOMOUS-UAV
I want transmitir continuamente mi posición geospacial y velocidad mediante un canal mTLS validado cada 100 ms
To que la plataforma valide la coherencia cinemática y proyecte el estado al `ACT-DRONE-OPERATOR` con latencia sub-50 ms.

## Precondiciones

- `[PRE-1]` El UAV posee un certificado criptográfico X.509 válido expedido por la CA de la flota con `Hardware-UUID` en el SAN y el gateway `SEC-ENC-DMZ-INGEST` exige TLS 1.3 mTLS (`CONNECTION-PENDING -> STREAM-AUTHENTICATED`).
- `[PRE-2]` La frecuencia nominal de emisión es de 10 Hz (1 `TERM-TELEMETRY-FRAME` cada 100 ms).

## Flujo Principal

1. El UAV abre conexión WebSocket segura con autenticación mTLS (`CONNECTION-PENDING -> STREAM-AUTHENTICATED`).
2. El UAV transmite una `TERM-TELEMETRY-FRAME` estructurada con latitud, longitud, altitud y velocidad cada 100 ms.
3. El sistema valida la coherencia cinemática conforme a `BR-TELEMETRY-VALIDITY` en menos de 50 ms.
4. El sistema envía ACK (`PROCESSED`) al dron y publica el evento normalizado en el topic Kafka `telemetry.normalized.v1` (`STREAM-AUTHENTICATED -> FRAME-PUBLISHED`).

## Condiciones de Fallo

- `[FAIL-1 -> PRE-1]` Si el cliente no presenta certificado X.509 o presenta un certificado inválido/no confiable, el gateway aborta el handshake TLS antes de abrir el WebSocket y registra alerta SIEM (`CONNECTION-PENDING -> FRAME-REJECTED`).
- `[FAIL-2 -> BR-TELEMETRY-VALIDITY]` Si las coordenadas entre dos tramas de 100 ms implican un salto cinemático imposible, la trama se descarta inmediatamente con error `NACK-INVALID-KINEMATICS` y se registra alerta geospacial (`STREAM-AUTHENTICATED -> FRAME-REJECTED`).

## Restricciones No Funcionales

- **Latencia**: El 99.9% de las tramas válidas deben procesarse y enrutarse en menos de 50 ms (`QR-LATENCY-REALTIME`).
- **Seguridad**: Autenticación mutua TLS 1.3 obligatoria en `SEC-ENC-DMZ-INGEST` (`SEC-REQ-MTLS-STREAM`).
