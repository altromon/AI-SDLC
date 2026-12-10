---
id: SEC-REQ-MTLS-STREAM
type: security-requirement
title: Autenticación Criptográfica Mutua (mTLS) en Ingesta
status: active
version: 1.0.0
schema-version: '1.0'
security-domain: authentication
mitigates-abuse-case:
  - ABUSE-TELEMETRY-SPOOFING
enforced-in-enclave: SEC-ENC-DMZ-INGEST
compliance-references:
  - NIST-SP-800-207-ZeroTrust
acceptance-format: gherkin
cucumber-tags:
  - '@SEC-REQ-MTLS-STREAM'
  - '@security'
  - '@mtls'
supersedes: null
superseded-by: null
quality-attribute: security
applies-to:
  - UC-STREAM-TELEMETRY
verification:
  - scenario-ref: SB-MTLS-STREAM-AUTH
---

# SEC-REQ-MTLS-STREAM: Autenticación Mutua mTLS en Ingesta

## Requisito

Toda conexión WebSocket hacia el gateway de ingesta en `SEC-ENC-DMZ-INGEST` DEBE requerir TLS 1.3 con autenticación mutua (mTLS), validando que el certificado cliente X.509 esté firmado por la CA de dispositivos autorizados y contenga el `Hardware-UUID` en el Subject Alternative Name (SAN).

## Justificación

Mitiga `ABUSE-TELEMETRY-SPOOFING` bloqueando conexiones sin certificado o con certificados no confiables antes de invocar la lógica de aplicación.
