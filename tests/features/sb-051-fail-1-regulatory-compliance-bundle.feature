# language: es
# Source: specs/product/sb-051-fail-1-regulatory-compliance-bundle.md
@SB-051-FAIL-1-REGULATORY-COMPLIANCE-BUNDLE @automated @regression @UC-051-REGULATORY-COMPLIANCE-BUNDLE
Característica: Rechazo determinista en Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)
  Escenario: Rechazo determinista en Generación del paquete de evidencia de cumplimiento normativo (EU AI Act, ISO/IEC 42001, NIST SSDF)
    Dado un entorno con precondición incumplida o entrada inválida para UC-051-REGULATORY-COMPLIANCE-BUNDLE
    Cuando se ejecuta UC-051-REGULATORY-COMPLIANCE-BUNDLE con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
