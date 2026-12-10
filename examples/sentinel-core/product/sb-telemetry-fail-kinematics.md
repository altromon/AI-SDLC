---
id: SB-TELEMETRY-FAIL-KINEMATICS
type: structured-behaviour
title: Detección y rechazo de tramas con salto cinemático imposible
status: active
illustrates:
  - UC-STREAM-TELEMETRY
  - BR-TELEMETRY-VALIDITY
covers-transition:
  lifecycle: LC-TELEMETRY-STREAM-LIFECYCLE
  transition: TR-TELEMETRY-REJECT
given:
  - el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando
  - el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido
  - la última posición registrada del dron fue latitud 40.4168 y longitud -3.7038
when: el dron envía 100ms después una trama con salto imposible de 50.0 km
then:
  - el sistema detecta la violación de la regla cinemática BR-TELEMETRY-VALIDITY
  - la trama es descartada inmediatamente con error "NACK-INVALID-KINEMATICS"
  - se registra un evento de alerta geospacial en el log estructurado
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Intención

[COVERS: FAIL-2 | BR-TELEMETRY-VALIDITY]
Verifica que el gateway rechaza tramas con desplazamientos imposibles entre tramas de 100 ms sin publicarlas en Kafka.

## Límites

Cubre `TR-TELEMETRY-REJECT` (`STREAM-AUTHENTICATED -> FRAME-REJECTED`) en `LC-TELEMETRY-STREAM-LIFECYCLE`.
