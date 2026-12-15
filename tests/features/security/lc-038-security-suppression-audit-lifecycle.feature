# language: es
# Source: specs/product/lc-038-security-suppression-audit-lifecycle.md
@LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Supresiones Auditadas con Caducidad e Inventario de Excepciones de Seguridad
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-038-EVALUATING | El actor invoca UC-038-SECURITY-SUPPRESSION-AUDIT |
      | STATE-038-PENDING | se ejecuta la verificación de seguridad |
