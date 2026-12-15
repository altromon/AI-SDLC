# language: es
# Source: specs/product/sb-033-fail-1-architecture-templates.md
@SB-033-FAIL-1-ARCHITECTURE-TEMPLATES @automated @regression @UC-033-ARCHITECTURE-TEMPLATES
Característica: Detección de plantilla faltante o con frontmatter YAML inválido
  Escenario: Detección de plantilla faltante o con frontmatter YAML inválido
    Dado una plantilla de arquitectura ausente o con cabecera YAML malformada
    Cuando se ejecuta la suite de validación de plantillas
    Entonces la prueba falla identificando la plantilla no conforme
