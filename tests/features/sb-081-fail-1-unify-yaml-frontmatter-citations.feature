# language: es
# Source: specs/product/sb-081-fail-1-unify-yaml-frontmatter-citations.md
@SB-081-FAIL-1-UNIFY-YAML-FRONTMATTER-CITATIONS @automated @regression @UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
Característica: Rechazo determinista en Unify Upstream Cryptographic Citations into YAML Frontmatter
  Escenario: Rechazo determinista en Unify Upstream Cryptographic Citations into YAML Frontmatter
    Dado un entorno con precondición incumplida o entrada inválida para UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS
    Cuando se ejecuta UC-081-UNIFY-YAML-FRONTMATTER-CITATIONS con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
