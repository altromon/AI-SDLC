# language: es
# Source: specs/product/lc-080-align-skills-agent-templates-prose-digests-lifecycle.md
@LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-080-EVALUATING | El actor invoca UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS |
      | STATE-080-PENDING | se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con entradas y artefactos conformes |
      | STATE-080-PENDING | se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con una precondición incumplida o violación determinista |
