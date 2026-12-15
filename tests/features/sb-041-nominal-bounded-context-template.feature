# language: es
# Source: specs/product/sb-041-nominal-bounded-context-template.md
@SB-041-NOMINAL-BOUNDED-CONTEXT-TEMPLATE @automated @regression @UC-041-BOUNDED-CONTEXT-TEMPLATE
Característica: Inicialización de proyecto genera la plantilla de bounded context en templates/product/
  Escenario: Inicialización de proyecto genera la plantilla de bounded context en templates/product/
    Dado un directorio vacío para un nuevo proyecto
    Cuando se ejecuta la inicialización mediante "initProject"
    Entonces el archivo "templates/product/bounded-context.template.md" existe en el disco
    Y contiene frontmatter válido con tipo "bounded-context" y prefijo "BC-"
    Y define secciones para propósito, lenguaje ubicuo, mapeo de contextos y componentes
