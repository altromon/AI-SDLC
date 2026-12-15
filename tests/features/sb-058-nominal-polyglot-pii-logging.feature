# language: es
# Source: specs/product/sb-058-nominal-polyglot-pii-logging.md
@SB-058-NOMINAL-POLYGLOT-PII-LOGGING @automated @regression @UC-058-POLYGLOT-PII-LOGGING
Característica: Ejecución nominal conforme de Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml
  Escenario: Ejecución nominal conforme de Inspección políglota de PII-SAST en logs cruzada con DATA-ASSET-* y privacy-policy.yaml
    Dado un repositorio y entorno conformes para UC-058-POLYGLOT-PII-LOGGING
    Cuando se ejecuta UC-058-POLYGLOT-PII-LOGGING con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
