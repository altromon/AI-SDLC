# language: es
# Source: specs/product/sb-040-nominal-release-supply-chain-provenance.md
@SB-040-NOMINAL-RELEASE-SUPPLY-CHAIN-PROVENANCE @automated @regression @UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
Característica: El workflow de release contiene procedencia npm y steps de firma Sigstore y atestación SLSA
  Escenario: El workflow de release contiene procedencia npm y steps de firma Sigstore y atestación SLSA
    Dado el archivo de workflow de GitHub Actions ".github/workflows/release.yml"
    Cuando se audita la configuración de permisos y publicación
    Entonces contiene el permiso "id-token: write" y "attestations: write"
    Y el comando de publicación de changesets incluye "--provenance"
    Y incluye la instalación de Cosign con "sigstore/cosign-installer"
    Y incluye la acción de atestación de procedencia SLSA "actions/attest-build-provenance"
