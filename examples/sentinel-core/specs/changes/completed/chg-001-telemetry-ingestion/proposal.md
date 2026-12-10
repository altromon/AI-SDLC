---
id: CHG-001-TELEMETRY-INGESTION
type: spec-change-proposal
title: Implementación del Gateway de Ingesta Telemétrica WSS con mTLS
status: approved
pdac-scope: cited
version: "1.0.0"
schema-version: "1.0"
author: "agent-developer / Carlos Mendoza (Lead Architect)"
handoff: "HOF-001-TELEMETRY-INGESTION"
sdd-framework-compat:
  - "openspec"
  - "speckit"
citations:
  - id: "UC-STREAM-TELEMETRY"
    digest: "sha256:52382e79c6a0e4f439511de3b533c0162787423377693ad5838b5adf1f128896"
    comment: "Caso de uso que define la transmisión continua de telemetría a 10 Hz."
  - id: "FR-TELEMETRY-STREAM-001"
    digest: "sha256:131362a6052cb67ba8f3232cf5c46d55714716710528be771cd0cab2d9049ff8"
    comment: "Requerimiento funcional de ingesta con trazabilidad 360° y criterios Gherkin/Cucumber."
  - id: "SEC-REQ-MTLS-STREAM"
    digest: "sha256:39abea0efb7a117091e61de3a5c0076008a06a40d9713d07ce5d2311255ad24a"
    comment: "Requisito de seguridad mTLS con trazabilidad 360° a enclave y pruebas."
  - id: "QR-LATENCY-REALTIME"
    digest: "sha256:b2b6095fcdceed9e01c73884e892bff94a605118ca409e9af04aeddd63c9f37d"
    comment: "Requerimiento de calidad para latencia de ingesta sub-100ms."
  - id: "CMP-TELEMETRY-INGEST"
    digest: "sha256:47392488b8bacab46e832c3d68b130e3115f49d87f7830e663933ea53072fcc6"
    comment: "Servicio arquitectónico que implementa el gateway."
---

# Propuesta de Cambio: CHG-001-TELEMETRY-INGESTION

## 1. Motivación y Alcance
Este incremento de entrega implementa el socket receptor WebSocket WSS con mTLS en el enclave perimetral `SEC-ENC-DMZ-INGEST`, permitiendo que la flota de drones transmita telemetría en tiempo real y asegurando que cualquier atacante sin certificado válido sea abortado en el handshake.

## 2. Cumplimiento de Licencias OSS
Las dependencias añadidas han sido validadas contra `license-policy.yaml`:
- `ws` (MIT - Permitida)
- `pino` (MIT - Permitida)
- `kafkajs` (Apache-2.0 - Permitida)
- Cero dependencias virales (GPL/AGPL) y cero licencias comerciales de pago.

---

## 3. Historial de Revisiones

| Versión | Fecha | Autor | Descripción del Cambio | Estado |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-09-03 | Carlos Mendoza | Propuesta con citaciones de trazabilidad 360° verificadas | Aceptado |
