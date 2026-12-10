# language: es
# Source: specs/product/lc-051-regulatory-compliance-bundle-lifecycle.md
@LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-051-EVALUATING | El actor invoca UC-051-REGULATORY-COMPLIANCE-BUNDLE |
      | STATE-051-PENDING | se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con entradas y artefactos conformes |
      | STATE-051-PENDING | se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con una precondición incumplida o violación determinista |
