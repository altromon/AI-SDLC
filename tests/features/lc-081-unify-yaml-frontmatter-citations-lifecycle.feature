# language: es
# Source: specs/product/lc-081-unify-yaml-frontmatter-citations-lifecycle.md
@LC-081-UNIFY-YAML-FRONTMATTER-CITATIONS-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Unify Upstream Cryptographic Citations into YAML Frontmatter
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-081-EVALUATING | El actor invoca UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS |
      | STATE-081-PENDING | se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con entradas y artefactos conformes |
      | STATE-081-PENDING | se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con una precondición incumplida o violación determinista |
