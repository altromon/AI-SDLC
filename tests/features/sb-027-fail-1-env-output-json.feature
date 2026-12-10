# language: es
# Source: specs/product/sb-027-fail-1-env-output-json.md
@SB-027-FAIL-1-ENV-OUTPUT-JSON @automated @regression @UC-027-ENV-OUTPUT-JSON
Característica: Ignorar valores no JSON en variables de entorno de formato
  Escenario: Ignorar valores no JSON en variables de entorno de formato
    Dado la variable de entorno "AISDLC_OUTPUT" establecida en un valor no reconocido
    Cuando se ejecuta el comando de verificación sin flags de formato
    Entonces la salida mantiene el formato de texto legible por defecto
