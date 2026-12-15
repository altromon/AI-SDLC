# language: es
# Source: specs/product/sb-057-fail-1-sarif-sast-ingestion.md
@SB-057-FAIL-1-SARIF-SAST-INGESTION @automated @regression @UC-057-SARIF-SAST-INGESTION
Característica: Rechazo determinista en Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista
  Escenario: Rechazo determinista en Ingesta de reportes OASIS SARIF v2.1.0 externos para evaluación SAST determinista
    Dado un entorno con precondición incumplida o entrada inválida para UC-057-SARIF-SAST-INGESTION
    Cuando se ejecuta UC-057-SARIF-SAST-INGESTION con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
