# language: es
# Source: specs/product/sb-051-nominal-regulatory-compliance-bundle.md
@SB-051-NOMINAL-REGULATORY-COMPLIANCE-BUNDLE @automated @regression @UC-051-REGULATORY-COMPLIANCE-BUNDLE
Característica: Ejecución nominal conforme de Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)
  Escenario: Ejecución nominal conforme de Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)
    Dado un repositorio y entorno conformes para UC-051-REGULATORY-COMPLIANCE-BUNDLE
    Cuando se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
