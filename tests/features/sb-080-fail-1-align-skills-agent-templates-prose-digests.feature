# language: es
# Source: specs/product/sb-080-fail-1-align-skills-agent-templates-prose-digests.md
@SB-080-FAIL-1-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS @automated @regression @UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
Característica: Rechazo determinista en Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration
  Escenario: Rechazo determinista en Align Skills, Agent Templates, CLI Remediation, Prose Citation Digests, and CHG-070 Integration
    Dado un entorno con precondición incumplida o entrada inválida para UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS
    Cuando se ejecuta UC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
