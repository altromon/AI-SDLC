# language: es
# Source: specs/product/sb-036-fail-1-quality-baseline-ratchet.md
@SB-036-FAIL-1-QUALITY-BASELINE-RATCHET @automated @regression @UC-036-QUALITY-BASELINE-RATCHET
Característica: Empeoramiento de métrica en función registrada en baseline bloquea el gate
  Escenario: Empeoramiento de métrica en función registrada en baseline bloquea el gate
    Dado una función registrada en baseline con complejidad ciclomática 12
    Cuando se modifica la función incrementando su complejidad a 15
    Entonces el motor detecta el empeoramiento métrico respecto al baseline
    Y el Quality Gate rechaza el cambio con código de salida 1
