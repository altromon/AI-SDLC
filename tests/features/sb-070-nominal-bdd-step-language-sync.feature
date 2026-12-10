# language: es
# Source: specs/product/sb-070-nominal-bdd-step-language-sync.md
@SB-070-NOMINAL-BDD-STEP-LANGUAGE-SYNC @automated @regression @UC-070-BDD-STEP-LANGUAGE-SYNC
Característica: Ejecución nominal conforme de Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature
  Escenario: Ejecución nominal conforme de Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature
    Dado un repositorio y entorno conformes para UC-070-BDD-STEP-LANGUAGE-SYNC
    Cuando se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
