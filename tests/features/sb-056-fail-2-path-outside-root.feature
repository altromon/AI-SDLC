# language: es
# Source: specs/product/sb-056-fail-2-path-outside-root.md
@SB-056-FAIL-2-PATH-OUTSIDE-ROOT @automated @regression @UC-056-SCA-SBOM-INGESTION @BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
Característica: Rechazo de ruta SBOM fuera de la raíz del proyecto
  Escenario: Rechazo de ruta SBOM fuera de la raíz del proyecto
    Dado una ruta --sbom que apunta fuera de la raíz del proyecto o a un archivo inexistente o no regular
    Cuando se invoca la ingesta de SBOM en el escáner SCA
    Entonces el sistema rechaza la ruta con ERR_SBOM_PATH_OUTSIDE_ROOT o ERR_SBOM_NOT_FOUND
    Y no se lee ningún archivo externo ni se emiten resultados parciales
