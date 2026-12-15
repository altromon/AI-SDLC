# language: es
# Source: specs/product/sb-055-fail-1-missing-cli-or-cache.md
@SB-055-FAIL-1-MISSING-CLI-OR-CACHE @automated @regression @UC-055-SCA-OFFLINE-LICENSE-RESOLUTION @BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
Característica: Marcado UNRESOLVED sin abortar cuando falta CLI, caché o falla la salida
  Escenario: Marcado UNRESOLVED sin abortar cuando falta CLI, caché o falla la salida
    Dado una dependencia sin metadatos locales cuyo CLI está ausente, agota timeout o devuelve salida inválida
    Cuando el escáner SCA intenta resolver la licencia offline
    Entonces la dependencia se marca UNRESOLVED con un unresolvedReason explícito
    Y el escaneo no aborta ni descarga paquetes de red ni inventa licencias
