# language: es
# Source: specs/product/lc-070-bdd-step-language-sync-lifecycle.md
@LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-070-EVALUATING | El actor invoca UC-070-BDD-STEP-LANGUAGE-SYNC |
      | STATE-070-PENDING | se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con entradas y artefactos conformes |
      | STATE-070-PENDING | se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con una precondición incumplida o violación determinista |
