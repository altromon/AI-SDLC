# language: es
# Source: product/sb-mtls-stream-auth.md
@SB-MTLS-STREAM-AUTH @automated @regression @UC-STREAM-TELEMETRY
Característica: Rechazo de conexiones sin certificado cliente o con certificado inválido en mTLS
  Escenario: Rechazo de conexiones sin certificado cliente o con certificado inválido en mTLS
    Dado el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3
    Y la CA raíz de drones autorizados está cargada en el truststore del servidor
    Y un cliente intenta establecer conexión WSS sin certificado cliente X.509 válido
    Cuando se ejecuta la negociación TLS mTLS
    Entonces el handshake es abortado antes de invocar la lógica de aplicación
    Y no se permite la apertura del socket WebSocket
    Y se registra un evento de alerta de seguridad con código "TLS_PEER_CERT_MISSING"
