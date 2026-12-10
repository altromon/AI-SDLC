# language: es
# Source: specs/product/sb-025-nominal-structured-json-verify.md
@SB-025-NOMINAL-STRUCTURED-JSON-VERIFY @automated @regression @UC-025-STRUCTURED-JSON-VERIFY
Característica: Emisión de salida JSON válida en verificación conforme
  Escenario: Emisión de salida JSON válida en verificación conforme
    Dado un repositorio conforme con las compuertas de calidad
    Cuando se ejecuta el comando de verificación con "--json"
    Entonces la salida estándar es JSON válido sin códigos ANSI y con "success" en true
