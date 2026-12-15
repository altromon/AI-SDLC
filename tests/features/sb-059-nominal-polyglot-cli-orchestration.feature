# language: es
# Source: specs/product/sb-059-nominal-polyglot-cli-orchestration.md
@SB-059-NOMINAL-POLYGLOT-CLI-ORCHESTRATION @automated @regression @UC-059-POLYGLOT-CLI-ORCHESTRATION
Característica: Ejecución nominal conforme de Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas
  Escenario: Ejecución nominal conforme de Orquestación políglota de CLIs SAST nativos vía SARIF v2.1.0 e instalador interactivo de herramientas
    Dado un repositorio y entorno conformes para UC-059-POLYGLOT-CLI-ORCHESTRATION
    Cuando se ejecuta UC-059-POLYGLOT-CLI-ORCHESTRATION con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
