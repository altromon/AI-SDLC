# language: es
# Source: product/sb-telemetry-nominal-ingest.md
@SB-TELEMETRY-NOMINAL-INGEST @automated @regression @UC-STREAM-TELEMETRY @BR-TELEMETRY-VALIDITY
Característica: Recepción, validación sub-50ms y publicación nominal de telemetría UAV
  Escenario: Recepción, validación sub-50ms y publicación nominal de telemetría UAV
    Dado el gateway de ingesta en el enclave DMZ se encuentra activo y escuchando
    Y el dron "UAV-ALPHA-01" ha completado el handshake mTLS con certificado de CA válido
    Y el dron envía una trama de telemetría nominal con latitud 40.4168 longitud -3.7038 altitud 120.5 y velocidad 15.0
    Cuando el gateway procesa la trama recibida
    Entonces la trama es validada exitosamente en menos de 50 milisegundos
    Y se envía un ACK de confirmación al dron
    Y se publica el evento en el topic Kafka "telemetry.normalized.v1"
