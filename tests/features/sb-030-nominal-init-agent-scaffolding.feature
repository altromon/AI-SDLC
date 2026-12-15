# language: es
# Source: specs/product/sb-030-nominal-init-agent-scaffolding.md
@SB-030-NOMINAL-INIT-AGENT-SCAFFOLDING @automated @regression @UC-030-INIT-AGENT-SCAFFOLDING
Característica: Inicialización limpia de repositorio con reglas para Cursor y Antigravity
  Escenario: Inicialización limpia de repositorio con reglas para Cursor y Antigravity
    Dado un directorio vacío de proyecto
    Cuando se ejecuta el comando "aisdlc init"
    Entonces se crean ".cursorrules", ".gemini/rules", las carpetas canónicas y las políticas base
