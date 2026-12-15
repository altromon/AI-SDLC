# language: es
# Source: specs/product/sb-025-fail-1-structured-json-verify.md
@SB-025-FAIL-1-STRUCTURED-JSON-VERIFY @automated @regression @UC-025-STRUCTURED-JSON-VERIFY
Característica: Código de salida no-cero ante violaciones deterministas en modo JSON
  Escenario: Código de salida no-cero ante violaciones deterministas en modo JSON
    Dado un repositorio con una violación determinista detectada
    Cuando se ejecuta el comando de verificación con "--json"
    Entonces el objeto JSON reporta el fallo y el proceso termina con código de salida 1
