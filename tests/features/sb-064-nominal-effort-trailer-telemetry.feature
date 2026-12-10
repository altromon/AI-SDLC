# language: es
# Source: specs/product/sb-064-nominal-effort-trailer-telemetry.md
@SB-064-NOMINAL-EFFORT-TRAILER @automated @regression @UC-064-REASONING-EFFORT-TRAILER @BR-SPEC-TRACEABILITY-INVARIANT
Característica: Captura normalizada de AI-Reasoning-Effort y desglose en Dashboard
  Escenario: Captura normalizada de AI-Reasoning-Effort y desglose en Dashboard
    Dado un entorno de agente con AI_REASONING_EFFORT válido o un commit con trailer AI-Reasoning-Effort insensible a mayúsculas
    Cuando se procesa la identidad, se formatea o parsea el trailer y se genera reports/dashboard.html
    Entonces detectAuthorIdentity y parseCommitTrailers normalizan el valor a low, medium, high o max en minúsculas
    Y formatCommitTrailers emite AI-Reasoning-Effort y dashboard-html renderiza el desglose por modelo y esfuerzo
