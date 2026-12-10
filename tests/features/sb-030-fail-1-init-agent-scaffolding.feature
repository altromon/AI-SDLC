# language: es
# Source: specs/product/sb-030-fail-1-init-agent-scaffolding.md
@SB-030-FAIL-1-INIT-AGENT-SCAFFOLDING @automated @regression @UC-030-INIT-AGENT-SCAFFOLDING
Característica: Protección ante ruta de destino inválida o inexistente con fallo controlado
  Escenario: Protección ante ruta de destino inválida o inexistente con fallo controlado
    Dado una ruta destino inaccesible o bloqueada por confinamiento
    Cuando se intenta ejecutar "aisdlc init" sobre dicha ruta
    Entonces el comando aborta de forma controlada informando el error sin corrupción parcial
