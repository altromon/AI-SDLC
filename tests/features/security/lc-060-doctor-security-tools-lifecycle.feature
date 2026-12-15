# language: es
# Source: specs/product/lc-060-doctor-security-tools-lifecycle.md
@LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-060-EVALUATING | El actor invoca UC-060-DOCTOR-SECURITY-TOOLS |
      | STATE-060-PENDING | se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con entradas y artefactos conformes |
      | STATE-060-PENDING | se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con una precondición incumplida o violación determinista |
