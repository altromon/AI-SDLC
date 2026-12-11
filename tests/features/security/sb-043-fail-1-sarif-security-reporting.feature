# language: es
# Source: specs/product/sb-043-fail-1-sarif-security-reporting.md
@SB-043-FAIL-1-SARIF-SECURITY-REPORTING @automated @regression @UC-043-SARIF-SECURITY-REPORTING
Característica: Detección de vulnerabilidades bloqueantes reflejadas como error en SARIF
  Escenario: Detección de vulnerabilidades bloqueantes reflejadas como error en SARIF
    Dado una violación crítica de inyección de comandos o credencial expuesta
    Cuando se serializa el hallazgo a formato SARIF
    Entonces el resultado se categoriza con nivel "error"
    Y se incluye la recomendación y mensaje descriptivo de remediación
