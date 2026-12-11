# language: es
# Source: product/sb-telemetry-fail-kinematics.md
@SB-TELEMETRY-FAIL-KINEMATICS @automated @regression @UC-STREAM-TELEMETRY @BR-TELEMETRY-VALIDITY
Característica: Detección y rechazo de tramas con salto cinemático imposible
  Escenario: Detección y rechazo de tramas con salto cinemático imposible
    Dado el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando
    Y el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido
    Y la última posición registrada del dron fue latitud 40.4168 y longitud -3.7038
    Cuando el dron envía 100ms después una trama con salto imposible de 50.0 km
    Entonces el sistema detecta la violación de la regla cinemática BR-TELEMETRY-VALIDITY
    Y la trama es descartada inmediatamente con error "NACK-INVALID-KINEMATICS"
    Y se registra un evento de alerta geospacial en el log estructurado
