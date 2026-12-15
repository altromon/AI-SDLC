# language: es
# Source: specs/product/lc-061-increment-profile-and-semver-guard-lifecycle.md
@LC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-LIFECYCLE @invalid @sneak-path
Característica: Ciclo de Vida de Selección interactiva de perfil de fricción, versionado SemVer por precedencia en aisdlc-increment y bloqueo determinista SDD en guard-branch.cjs
  Esquema del escenario: Transiciones no permitidas (sneak paths)
    Dado que el ciclo de vida está en estado "<state>"
    Cuando se aplica el disparador "<trigger>"
    Entonces la transición es rechazada

    Ejemplos:
      | state | trigger |
      | STATE-061-EVALUATING | El actor invoca UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD |
      | STATE-061-PENDING | se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con entradas y artefactos conformes |
      | STATE-061-PENDING | se ejecuta UC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD con una precondición incumplida o violación determinista |
