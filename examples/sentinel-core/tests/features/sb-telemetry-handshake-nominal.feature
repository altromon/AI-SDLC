# language: es
# Source: product/sb-telemetry-handshake-nominal.md
@SB-TELEMETRY-HANDSHAKE-NOMINAL @automated @regression @UC-STREAM-TELEMETRY
Característica: Handshake mTLS exitoso con certificado X.509 de CA autorizada
  Escenario: Handshake mTLS exitoso con certificado X.509 de CA autorizada
    Dado el gateway de ingesta perimetral SEC-ENC-DMZ-INGEST está configurado con TLS 1.3
    Y la CA raíz de drones autorizados está cargada en el truststore del servidor
    Y el dron "UAV-ALPHA-01" presenta un certificado X.509 válido con Hardware-UUID en SAN
    Cuando se ejecuta el handshake mTLS
    Entonces el canal WSS queda autenticado y listo para recibir tramas a 10 Hz
