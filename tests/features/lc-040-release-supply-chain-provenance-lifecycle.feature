# language: es
# Source: specs/product/lc-040-release-supply-chain-provenance-lifecycle.md
@LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Firma Criptográfica con Sigstore/Cosign y Procedencia SLSA en Publicación de Release
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-040-EVALUATING | El actor invoca UC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE |
      | STATE-040-PENDING | se audita la configuración de permisos y publicación |
      | STATE-040-PENDING | se ejecuta la auditoría estricta de Supply Chain Security |
