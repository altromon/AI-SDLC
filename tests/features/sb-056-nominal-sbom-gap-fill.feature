# language: es
# Source: specs/product/sb-056-nominal-sbom-gap-fill.md
@SB-056-NOMINAL-SBOM-GAP-FILL @automated @regression @UC-056-SCA-SBOM-INGESTION @BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
Característica: Fusión de SBOM válido rellenando solo huecos con precedencia local
  Escenario: Fusión de SBOM válido rellenando solo huecos con precedencia local
    Dado un SBOM CycloneDX o SPDX válido dentro de la raíz del proyecto
    Y dependencias donde unas están UNRESOLVED localmente y otras ya resueltas localmente
    Cuando se ejecuta el escaneo SCA con --sbom indicando la ruta explícita
    Entonces las dependencias UNRESOLVED adoptan la licencia del SBOM con procedencia sbom-declared
    Y las dependencias ya resueltas localmente conservan su licencia local sin sobrescritura
    Y los componentes sin licencia o con NOASSERTION, NONE o LicenseRef-* quedan como UNKNOWN
