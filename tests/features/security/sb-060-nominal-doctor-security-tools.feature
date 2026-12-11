# language: es
# Source: specs/product/sb-060-nominal-doctor-security-tools.md
@SB-060-NOMINAL-DOCTOR-SECURITY-TOOLS @automated @regression @UC-060-DOCTOR-SECURITY-TOOLS
Característica: Ejecución nominal conforme de Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor
  Escenario: Ejecución nominal conforme de Diagnóstico de herramientas opcionales de seguridad (semgrep, trivy, gitleaks) en aisdlc doctor
    Dado un repositorio y entorno conformes para UC-060-DOCTOR-SECURITY-TOOLS
    Cuando se ejecuta UC-060-DOCTOR-SECURITY-TOOLS con entradas y artefactos conformes
    Entonces la operación completa exitosamente y alcanza el estado conforme
