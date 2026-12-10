# language: es
# Source: specs/product/sb-058-fail-1-polyglot-pii-logging.md
@SB-058-FAIL-1-POLYGLOT-PII-LOGGING @automated @regression @UC-058-POLYGLOT-PII-LOGGING
Característica: Rechazo determinista en Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml
  Escenario: Rechazo determinista en Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml
    Dado un entorno con precondición incumplida o entrada inválida para UC-058-POLYGLOT-PII-LOGGING
    Cuando se ejecuta UC-058-POLYGLOT-PII-LOGGING con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
