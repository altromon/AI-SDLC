# language: es
# Source: specs/product/sb-063-nominal-modality-driver-match.md
@SB-063-NOMINAL-MODALITY-DRIVER-MATCH @automated @regression @UC-063-UI-E2E-MODALITY-GATE @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Aprobación del Gate UI/E2E con firma de driver real por modalidad
  Escenario: Aprobación del Gate UI/E2E con firma de driver real por modalidad
    Dado un repositorio con componentes UI en Web, Desktop, Console o Mobile
    Y pruebas UI/E2E que referencian cada componente y usan una firma real del driver de su modalidad
    Cuando se ejecuta verifyQualityGate en modo STRICT con política por defecto en memoria
    Entonces require_ui_component_tests es true por defecto aunque falte test_enforcement en quality-policy.yaml
    Y untestedUiComponents resulta vacío y el Quality Gate aprueba
