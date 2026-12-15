# language: es
# Source: specs/product/sb-055-nominal-offline-resolution.md
@SB-055-NOMINAL-OFFLINE-RESOLUTION @automated @regression @UC-055-SCA-OFFLINE-LICENSE-RESOLUTION @BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY @BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
Característica: Resolución offline desde metadatos locales o CLI endurecido
  Escenario: Resolución offline desde metadatos locales o CLI endurecido
    Dado un proyecto con dependencias instaladas o cacheadas localmente y sin acceso a red
    Cuando se ejecuta el escaneo SCA offline para resolver licencias
    Entonces los metadatos locales resuelven la licencia SPDX sin invocar CLIs externos
    Y en ausencia de metadatos locales en un repositorio seguro el CLI endurecido resuelve la licencia sin tráfico de red
