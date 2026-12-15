# language: es
# Source: specs/product/lc-027-env-output-json-lifecycle.md
@LC-027-ENV-OUTPUT-JSON-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Control de Formato JSON por Variables de Entorno
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-027-EVALUATING | El actor invoca UC-027-ENV-OUTPUT-JSON |
      | STATE-027-PENDING | se ejecuta el comando de verificación sin flags de formato |
      | STATE-027-PENDING | se ejecuta un comando de verificación sin flags explícitos de formato |
