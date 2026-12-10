---
id: SB-MTLS-STREAM-AUTH
type: structured-behaviour
title: Rechazo de conexiones sin certificado cliente o con certificado inválido en mTLS
status: active
illustrates:
  - UC-STREAM-TELEMETRY
covers-transition:
  lifecycle: LC-TELEMETRY-STREAM-LIFECYCLE
  transition: TR-TELEMETRY-HANDSHAKE-FAIL
given:
  - el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3
  - la CA raíz de drones autorizados está cargada en el truststore del servidor
  - un cliente intenta establecer conexión WSS sin certificado cliente X.509 válido
when: se ejecuta la negociación TLS mTLS
then:
  - el handshake es abortado antes de invocar la lógica de aplicación
  - no se permite la apertura del socket WebSocket
  - se registra un evento de alerta de seguridad con código "TLS_PEER_CERT_MISSING"
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Intención

[COVERS: FAIL-1 | PRE-1]
Verifica la mitigación `SEC-REQ-MTLS-STREAM` frente a `ABUSE-TELEMETRY-SPOOFING` bloqueando conexiones sin certificado cliente o con certificado inválido.

## Límites

Cubre `TR-TELEMETRY-HANDSHAKE-FAIL` (`CONNECTION-PENDING -> FRAME-REJECTED`) en `LC-TELEMETRY-STREAM-LIFECYCLE`.
