# language: es
# Source: specs/product/sb-038-nominal-security-suppression-audit.md
@SB-038-NOMINAL-SECURITY-SUPPRESSION-AUDIT @automated @regression @UC-038-SECURITY-SUPPRESSION-AUDIT
Característica: Supresión válida con fecha futura es aceptada y silencia el hallazgo
  Escenario: Supresión válida con fecha futura es aceptada y silencia el hallazgo
    Dado una línea de código con un hallazgo de seguridad y una supresión válida con fecha futura
    Cuando se ejecuta la verificación de seguridad
    Entonces el hallazgo es tolerado como supresión activa
    Y la supresión queda registrada en "reports/SUPPRESSIONS_AUDIT.md"
