# language: es
# Source: specs/product/lc-079-sca-recursive-doctor-toolchains-lifecycle.md
@LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Recursive Multi-Ecosystem SCA Scanning and Stack-Aware Doctor Toolchains
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-079-EVALUATING | El actor invoca UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS |
      | STATE-079-PENDING | se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con entradas y artefactos conformes |
      | STATE-079-PENDING | se ejecuta UC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS con una precondición incumplida o violación determinista |
