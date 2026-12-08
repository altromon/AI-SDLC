---
id: CHG-001-TELEMETRY-INGESTION
type: spec-change-proposal
title: Implementación del Gateway de Ingesta Telemétrica WSS con mTLS
status: approved
version: "1.0.0"
schema-version: "1.0"
author: "agent-developer / Carlos Mendoza (Lead Architect)"
handoff: "HOF-001-TELEMETRY-INGESTION"
sdd-framework-compat:
  - "openspec"
  - "speckit"
citations:
  - id: "UC-STREAM-TELEMETRY"
    digest: "sha256:7b270ac1300fef95202206e4795808b8d44d5f0981f308247bc3985a96ff7162"
    comment: "Caso de uso que define la transmisión continua de telemetría a 10 Hz."
  - id: "FR-TELEMETRY-STREAM-001"
    digest: "sha256:bba2b12aa4ba1876f96d30a4e8f437afcc55520a45ad511e99c0d487c2bc9a69"
    comment: "Requerimiento funcional de ingesta con trazabilidad 360° y criterios Gherkin/Cucumber."
  - id: "SEC-REQ-MTLS-STREAM"
    digest: "sha256:bb567c40ad66780c072f00d3d13b2217e8b5fbe2d65d04eb4af00e35bf2990e9"
    comment: "Requisito de seguridad mTLS con trazabilidad 360° a enclave y pruebas."
  - id: "QR-LATENCY-REALTIME"
    digest: "sha256:279b3563352b21e1636c43405ebbeede63d53c54d89172e59b0707b288dfbbee"
    comment: "Requerimiento de calidad para latencia de ingesta sub-100ms."
  - id: "CMP-TELEMETRY-INGEST"
    digest: "sha256:4e56f09d2accb7036767ae35fdd902a5ecfd6dc8eca090d38d2d5a7bd06649df"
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
