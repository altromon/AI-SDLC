# language: es
# Source: specs/product/sb-057-nominal-sarif-sast-ingestion.md
@SB-057-NOMINAL-SARIF-SAST-INGESTION @automated @regression @UC-057-SARIF-SAST-INGESTION
Característica: Ejecución nominal conforme de Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista
  Escenario: Ejecución nominal conforme de Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista
    Dado un repositorio y entorno conformes para UC-057-SARIF-SAST-INGESTION
    Cuando se ejecuta UC-057-SARIF-SAST-INGESTION con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
