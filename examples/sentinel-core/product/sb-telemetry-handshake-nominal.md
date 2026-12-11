---
id: SB-TELEMETRY-HANDSHAKE-NOMINAL
type: structured-behaviour
title: Handshake mTLS exitoso con certificado X.509 de CA autorizada
status: active
illustrates:
  - UC-STREAM-TELEMETRY
covers-transition:
  lifecycle: LC-TELEMETRY-STREAM-LIFECYCLE
  transition: TR-TELEMETRY-HANDSHAKE
given:
  - el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3
  - la CA raíz de drones autorizados está cargada en el truststore del servidor
  - el dron "UAV-ALPHA-01" presenta un certificado X.509 válido con Hardware-UUID en SAN
when: se ejecuta el handshake mTLS
then:
  - el canal WSS queda autenticado y listo para recibir tramas a 10 Hz
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Intención

[COVERS: NOMINAL | PRE-1]
Verifica la transición `TR-TELEMETRY-HANDSHAKE` (`CONNECTION-PENDING -> STREAM-AUTHENTICATED`) en `LC-TELEMETRY-STREAM-LIFECYCLE`.

## Límites

Cubre únicamente la fase de autenticación mTLS previa al envío de tramas telemétricas.
