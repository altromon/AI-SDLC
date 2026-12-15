# language: es
# Source: specs/product/sb-026-nominal-agent-native-configs.md
@SB-026-NOMINAL-AGENT-NATIVE-CONFIGS @automated @regression @UC-026-AGENT-NATIVE-CONFIGS
Característica: Generación y sincronización de reglas nativas para IDEs
  Escenario: Generación y sincronización de reglas nativas para IDEs
    Dado un repositorio con directivas canónicas configuradas
    Cuando se ejecuta la sincronización de configuraciones nativas de agentes
    Entonces se generan los archivos de reglas para Cursor y Antigravity con la cabecera canónica
