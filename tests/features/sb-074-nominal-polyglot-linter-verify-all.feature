# language: es
# Source: specs/product/sb-074-nominal-polyglot-linter-verify-all.md
@SB-074-NOMINAL-POLYGLOT-LINTER-VERIFY-ALL @automated @regression @UC-074-POLYGLOT-LINTER-VERIFY-ALL
Característica: Ejecución nominal conforme de Polyglot Native Linter and Compiler Execution in aisdlc verify all
  Escenario: Ejecución nominal conforme de Polyglot Native Linter and Compiler Execution in aisdlc verify all
    Dado un repositorio y entorno conformes para UC-074-POLYGLOT-LINTER-VERIFY-ALL
    Cuando se ejecuta UC-074-POLYGLOT-LINTER-VERIFY-ALL con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
