# language: es
# Source: specs/product/sb-064-fail-1-invalid-or-missing-effort.md
@SB-064-FAIL-1-INVALID-OR-MISSING-EFFORT @automated @regression @UC-064-REASONING-EFFORT-TRAILER @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Descarte seguro de nivel de esfuerzo inválido o ausente como unspecified
  Escenario: Descarte seguro de nivel de esfuerzo inválido o ausente como unspecified
    Dado un commit o entorno sin trailer AI-Reasoning-Effort o con un valor fuera de low, medium, high y max
    Cuando detectAuthorIdentity, parseCommitTrailers y el generador de Dashboard procesan los metadatos
    Entonces el valor inválido se descarta como undefined y prepare-commit-msg no inyecta un trailer inválido
    Y el Dashboard agrupa esos commits bajo unspecified sin errores ni alteración de totales
