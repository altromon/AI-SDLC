# language: es
# Source: specs/product/sb-051b-fail-1-gherkin-polyglot-scaffold.md
@SB-051B-FAIL-1-GHERKIN-POLYGLOT-SCAFFOLD @automated @regression @UC-070-BDD-STEP-LANGUAGE-SYNC
Característica: Rechazo determinista en Polyglot Gherkin Step Definition Scaffolding CLI (aisdlc gherkin scaffold)
  Escenario: Rechazo determinista en Polyglot Gherkin Step Definition Scaffolding CLI (aisdlc gherkin scaffold)
    Dado un entorno con violación determinista para FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001
    Cuando se valida FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001 con entradas inválidas
    Entonces la validación de FR-051-GHERKIN-POLYGLOT-SCAFFOLD-001 falla de forma determinista
