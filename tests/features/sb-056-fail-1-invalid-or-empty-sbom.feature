# language: es
# Source: specs/product/sb-056-fail-1-invalid-or-empty-sbom.md
@SB-056-FAIL-1-INVALID-OR-EMPTY-SBOM @automated @regression @UC-056-SCA-SBOM-INGESTION @BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
Característica: Rechazo fail-closed de SBOM vacío, malformado o fuera de límites
  Escenario: Rechazo fail-closed de SBOM vacío, malformado o fuera de límites
    Dado un archivo SBOM vacío, malformado, no soportado, con claves inseguras o que supera límites de tamaño o profundidad
    Cuando el escáner SCA intenta ingerir el SBOM
    Entonces la ingesta falla cerrado con el código ERR_SBOM_* correspondiente
    Y no se reportan ni fusionan dependencias parciales
