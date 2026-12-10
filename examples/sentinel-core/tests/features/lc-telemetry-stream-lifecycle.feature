# language: es
# Source: product/lc-telemetry-stream-lifecycle.md
@LC-TELEMETRY-STREAM-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Ingesta y Validación de Tramas Telemétricas UAV
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | CONNECTION-PENDING | La trama presenta un salto cinemático imposible violando BR-TELEMETRY-VALIDITY |
      | CONNECTION-PENDING | La trama recibida cumple BR-TELEMETRY-VALIDITY y se procesa en menos de 50 ms |
      | STREAM-AUTHENTICATED | El UAV presenta certificado X.509 válido firmado por la CA de la flota con Hardware-UUID en SAN |
      | STREAM-AUTHENTICATED | El cliente no presenta certificado o presenta un certificado inválido o de CA desconocida |
