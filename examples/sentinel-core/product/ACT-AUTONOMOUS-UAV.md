---
id: ACT-AUTONOMOUS-UAV
type: actor
title: Vehículo Aéreo Autónomo No Tripulado (UAV Drone)
status: active
actor-kind: external-system
---

# ACT-AUTONOMOUS-UAV: Vehículo Aéreo Autónomo

## Rol

Dispositivo autónomo con piloto automático que navega rutas predefinidas y transmite estados de vuelo continuos hacia la plataforma para control de separación aérea.

## Responsabilidades

- Establecer conexión WebSocket segura mediante autenticación mTLS contra el gateway perimetral.
- Transmitir tramas binarias de telemetría geospacial (latitud, longitud, altitud, velocidad) a 10 Hz.
