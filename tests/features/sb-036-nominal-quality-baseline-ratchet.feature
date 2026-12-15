# language: es
# Source: specs/product/sb-036-nominal-quality-baseline-ratchet.md
@SB-036-NOMINAL-QUALITY-BASELINE-RATCHET @automated @regression @UC-036-QUALITY-BASELINE-RATCHET
Característica: Repositorio con deuda técnica heredada pasa el gate con baseline activo
  Escenario: Repositorio con deuda técnica heredada pasa el gate con baseline activo
    Dado un repositorio con violaciones de complejidad preexistentes registradas en "quality-baseline.json"
    Cuando se ejecuta "aisdlc verify quality" en modo ratchet
    Entonces las violaciones registradas en el baseline son toleradas como advertencias
    Y el veredicto del Quality Gate es satisfactorio con código de salida 0
