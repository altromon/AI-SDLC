# language: es
# Source: specs/product/sb-055-fail-2-blocked-repo-config.md
@SB-055-FAIL-2-BLOCKED-REPO-CONFIG @automated @regression @UC-055-SCA-OFFLINE-LICENSE-RESOLUTION @BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
Característica: Rechazo de CLI ante archivos de configuración bloqueantes en el repositorio
  Escenario: Rechazo de CLI ante archivos de configuración bloqueantes en el repositorio
    Dado un repositorio con archivos bloqueantes como .mvn/extensions.xml, .pnpmfile.cjs o .cargo/config.toml
    Cuando el escáner SCA evalúa la resolución por CLI
    Entonces el CLI externo es rechazado sin ejecutarse
    Y la dependencia sin metadatos locales queda UNRESOLVED con motivo blocked_by_repo_config
