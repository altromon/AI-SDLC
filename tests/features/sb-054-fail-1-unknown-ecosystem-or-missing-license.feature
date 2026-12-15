# language: es
# Source: specs/product/sb-054-fail-1-unknown-ecosystem-or-missing-license.md
@SB-054-FAIL-1-UNKNOWN-ECOSYSTEM-OR-MISSING-LICENSE @automated @regression @UC-054-SCA-MAVEN-LICENSE-PURL-FIX @BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
Característica: Fallback seguro ante licencia ausente o ecosistema desconocido en SBOM
  Escenario: Fallback seguro ante licencia ausente o ecosistema desconocido en SBOM
    Dado una dependencia sin fuente de licencia verificable o con ecosistema no reconocido
    Cuando el escáner SCA procesa la dependencia y genera el SBOM
    Entonces la dependencia sin licencia propia se reporta como UNKNOWN
    Y el ecosistema desconocido usa pkg:generic con advertencia y nunca pkg:npm
