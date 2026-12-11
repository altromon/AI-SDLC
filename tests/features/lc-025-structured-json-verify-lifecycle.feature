# language: es
# Source: specs/product/lc-025-structured-json-verify-lifecycle.md
@LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Verificación Determinista con Salida Estructurada JSON
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-025-EVALUATING | El actor invoca UC-025-STRUCTURED-JSON-VERIFY |
      | STATE-025-PENDING | se ejecuta el comando de verificación con "--json" |
