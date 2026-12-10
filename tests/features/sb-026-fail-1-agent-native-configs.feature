# language: es
# Source: specs/product/sb-026-fail-1-agent-native-configs.md
@SB-026-FAIL-1-AGENT-NATIVE-CONFIGS @automated @regression @UC-026-AGENT-NATIVE-CONFIGS
Característica: Detección de modificación no autorizada en archivo de reglas nativas
  Escenario: Detección de modificación no autorizada en archivo de reglas nativas
    Dado un archivo de reglas nativas alterado manualmente en disco
    Cuando se ejecuta la verificación de deriva de reglas
    Entonces se reporta la discrepancia de hash respecto al contenido canónico
