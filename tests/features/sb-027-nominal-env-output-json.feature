# language: es
# Source: specs/product/sb-027-nominal-env-output-json.md
@SB-027-NOMINAL-ENV-OUTPUT-JSON @automated @regression @UC-027-ENV-OUTPUT-JSON
Característica: Activación de formato JSON mediante AISDLC_OUTPUT o AISDLC_FORMAT
  Escenario: Activación de formato JSON mediante AISDLC_OUTPUT o AISDLC_FORMAT
    Dado la variable de entorno "AISDLC_FORMAT" establecida en "json"
    Cuando se ejecuta un comando de verificación sin flags explícitos de formato
    Entonces la salida se emite en formato JSON válido
