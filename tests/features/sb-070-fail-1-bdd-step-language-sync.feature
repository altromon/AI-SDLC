# language: es
# Source: specs/product/sb-070-fail-1-bdd-step-language-sync.md
@SB-070-FAIL-1-BDD-STEP-LANGUAGE-SYNC @automated @regression @UC-070-BDD-STEP-LANGUAGE-SYNC
Característica: Rechazo determinista en Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature
  Escenario: Rechazo determinista en Separación BDD declarativo vs ejecutable e inferencia estricta de lenguaje de step definitions por feature
    Dado un entorno con precondición incumplida o entrada inválida para UC-070-BDD-STEP-LANGUAGE-SYNC
    Cuando se ejecuta UC-070-BDD-STEP-LANGUAGE-SYNC con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
