# language: es
# Source: specs/product/sb-040-fail-1-release-supply-chain-provenance.md
@SB-040-FAIL-1-RELEASE-SUPPLY-CHAIN-PROVENANCE @automated @regression @UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
Característica: Intento de publicación en npm sin flag de procedencia o sin permisos OIDC
  Escenario: Intento de publicación en npm sin flag de procedencia o sin permisos OIDC
    Dado una configuración de pipeline donde se omite "--provenance" o falta el permiso "id-token: write"
    Cuando se ejecuta la auditoría estricta de Supply Chain Security
    Entonces la validación detecta incumplimiento de procedencia
    Y se marca la configuración como no conforme con el estándar AI-SDLC
