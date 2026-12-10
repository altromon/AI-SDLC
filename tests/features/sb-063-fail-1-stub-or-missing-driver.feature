# language: es
# Source: specs/product/sb-063-fail-1-stub-or-missing-driver.md
@SB-063-FAIL-1-STUB-OR-MISSING-DRIVER @automated @regression @UC-063-UI-E2E-MODALITY-GATE @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Bloqueo del Quality Gate ante prueba stub o ausencia de driver real
  Escenario: Bloqueo del Quality Gate ante prueba stub o ausencia de driver real
    Dado un componente UI detectado en src/ bajo alguna de las cuatro modalidades
    Y una prueba stub que solo menciona el componente en comentarios o ruta o carece de firma de driver de su modalidad
    Cuando se ejecuta verifyQualityGate en modo STRICT
    Entonces isUiComponentTested retorna false tras stripTestComments
    Y el componente se reporta en untestedUiComponents y el Quality Gate falla
