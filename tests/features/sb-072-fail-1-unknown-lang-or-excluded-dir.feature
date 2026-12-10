# language: es
# Source: specs/product/sb-072-fail-1-unknown-lang-or-excluded-dir.md
@SB-072-FAIL-1-UNKNOWN-LANG-OR-EXCLUDED-DIR @automated @regression @UC-072-POLYGLOT-REGISTRY-BDD-JVM-CPP @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Rechazo de lenguaje desconocido e ignorado de directorios excluidos
  Escenario: Rechazo de lenguaje desconocido e ignorado de directorios excluidos
    Dado un identificador de lenguaje no soportado o archivos ubicados dentro de directorios excluidos como target, build o .venv
    Cuando se invoca normalizeScaffoldLanguage o el descubrimiento de stacks y pruebas
    Entonces el lenguaje desconocido es rechazado de forma explícita y los archivos en directorios excluidos son ignorados
