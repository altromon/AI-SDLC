# language: es
# Source: specs/product/sb-038-fail-1-security-suppression-audit.md
@SB-038-FAIL-1-SECURITY-SUPPRESSION-AUDIT @automated @regression @UC-038-SECURITY-SUPPRESSION-AUDIT
Característica: Supresión con fecha de expiración vencida bloquea el Quality Gate
  Escenario: Supresión con fecha de expiración vencida bloquea el Quality Gate
    Dado una línea de código con un hallazgo de seguridad y una supresión con fecha de caducidad pasada
    Cuando se ejecuta la verificación de seguridad
    Entonces la supresión es identificada como expirada
    Y el Quality Gate de seguridad falla inmediatamente con código de salida 1
