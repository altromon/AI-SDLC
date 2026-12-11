---
id: FR-055-SCA-OFFLINE-LICENSE-RESOLUTION-001
type: functional-requirement
title: sca-offline-license-resolution
status: draft
derived-from:
  - UC-055-SCA-OFFLINE-LICENSE-RESOLUTION
  - BR-SCA-LICENSE-ATTRIBUTION-INTEGRITY
  - BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION
verification:
  - scenario-ref: SB-055-NOMINAL-OFFLINE-RESOLUTION
  - scenario-ref: SB-055-FAIL-1-MISSING-CLI-OR-CACHE
  - scenario-ref: SB-055-FAIL-2-BLOCKED-REPO-CONFIG
uses-terms:
  - TERM-055-SCA-OFFLINE-LICENSE-RESOLUTION
---

## Requisito
1. El escáner SCA DEBE resolver licencias SPDX de dependencias Python, Rust, Go, Java, .NET y Node de forma 100% offline, en orden: parseo de archivos locales -> CLI local endurecido (`pip-licenses`, `cargo`, `go`, `mvn`, `dotnet`, `npm`/`pnpm`) -> `UNRESOLVED`.
2. Los CLIs DEBEN ejecutarse conforme a `BR-SCA-EXTERNAL-CLI-SAFE-EXECUTION` (tabla de argv/entorno, sin shell, `cwd` acotado, timeout `<= 10 s`, `maxBuffer <= 5 MiB`, binario del `PATH` fuera de `rootDir`).
3. El CLI DEBE rechazarse (`blocked_by_repo_config`) si el repositorio contiene archivos bloqueantes (`.mvn/extensions.xml`, `.mvn/maven.config`, `Directory.Build.props|targets`, `global.json` con `msbuild-sdks`, `nuget.config`, `.pnpmfile.cjs`, `.npmrc`, `.cargo/config.toml` con `rustc-wrapper`/fuentes remotas, `rust-toolchain.toml`).
4. `UNRESOLVED` equivale a `UNKNOWN` para Gate 6 y código de salida, con `unresolvedReason` explícito sin abortar el escaneo ni inventar licencias.

## Justificación
Permite auditar proyectos políglotas en entornos offline sin falsos `UNKNOWN` y mitigando ejecución arbitraria de código desde configuraciones del repositorio.
