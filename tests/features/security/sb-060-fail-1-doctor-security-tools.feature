# language: es
# Source: specs/product/sb-060-fail-1-doctor-security-tools.md
@SB-060-FAIL-1-DOCTOR-SECURITY-TOOLS @automated @regression @UC-060-DOCTOR-SECURITY-TOOLS
Característica: Rechazo determinista en Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor
  Escenario: Rechazo determinista en Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor
    Dado un entorno con precondición incumplida o entrada inválida para UC-060-DOCTOR-SECURITY-TOOLS
    Cuando se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con una precondición incumplida o violación determinista
    Entonces la operación falla de forma determinista reportando el diagnóstico
