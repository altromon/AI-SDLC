---
id: BR-TELEMETRY-VALIDITY
type: business-rule
title: Invariante de Coherencia Cinemática de Telemetría
status: active
applies-to:
  - BC-TELEMETRY-INGEST
uses-terms:
  - TERM-TELEMETRY-FRAME
---

## Regla

Ningún `ACT-AUTONOMOUS-UAV` puede reportar una aceleración física superior a 4G (39.2 m/s²) ni un desplazamiento geospacial entre dos tramas de 100 ms que supere la velocidad máxima operativa del modelo (Mach 0.3 / 100 m/s). Cualquier `TERM-TELEMETRY-FRAME` que infrinja este invariante debe descartarse inmediatamente y registrarse como anomalía física o intento de spoofing.

## Justificación

Previene la inyección de aeronaves fantasma y saltos imposibles en la consola del `ACT-DRONE-OPERATOR`, protegiendo la separación aérea en tiempo real.
