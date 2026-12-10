---
id: BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
type: business-rule
title: Ejecución Segura de CLIs Externos de Gestores de Paquetes
status: active
applies-to:
  - BC-AI-SDLC-GOVERNANCE
---

# BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION: Ejecución Segura de CLIs Externos

## Regla

Todo CLI externo del escáner SCA (`pip-licenses`, `cargo`, `go`, `mvn`, `dotnet`, `npm`, `pnpm`) DEBE:
1. Preferir SIEMPRE el parseo puro de archivos (metadatos locales); el CLI es el segundo paso.
2. Ejecutarse SIN shell (`shell: false`), con binario, subcomando y flags de la tabla cerrada (`cargo metadata --offline --locked --frozen --format-version 1`, `go list -m -json all`, `mvn -o -B -ntp -q dependency:list`, `dotnet list package --include-transitive`, `npm ls --json --long --ignore-scripts --offline`, `pnpm licenses list --json --ignore-scripts`, `pip-licenses --format=json`); nunca interpolando datos del repositorio.
3. Rechazarse (fallback a parseo de archivos / `UNRESOLVED` con `blocked_by_repo_config`) si el repositorio contiene archivos bloqueantes (`.mvn/extensions.xml`, `.mvn/maven.config`, `Directory.Build.props`, `Directory.Build.targets`, `Directory.Packages.props`, `global.json` con `msbuild-sdks`, `nuget.config`, `.pnpmfile.cjs`, `.npmrc`, `.cargo/config.toml`, `.cargo/config`, `rust-toolchain.toml`).
4. Resolverse solo desde entradas absolutas del PATH del sistema fuera de `rootDir` (sin shims `.cmd`/`.bat` ni venv del repo).
5. Usar entorno por lista blanca, HOME/cachés temporales, `timeout` ≤ 10 s por invocación, `maxBuffer` ≤ 5 MiB y presupuesto global de 60 s.
6. Ser offline y de solo lectura; salida vacía o corrupta → `UNRESOLVED` (`invalid_output`); binario ausente o fallo → `UNRESOLVED`, nunca error fatal ni licencia inventada.

## Justificación

Mitiga Elevation of Privilege, Tampering, Spoofing, Denial of Service e Information Disclosure en entornos de escaneo SCA offline sin ejecutar código arbitrario del repositorio analizado.
