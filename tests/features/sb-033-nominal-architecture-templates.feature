# language: es
# Source: specs/product/sb-033-nominal-architecture-templates.md
@SB-033-NOMINAL-ARCHITECTURE-TEMPLATES @automated @regression @UC-033-ARCHITECTURE-TEMPLATES
Característica: Disponibilidad y validez de las 12 plantillas arc42 y NAF v4
  Escenario: Disponibilidad y validez de las 12 plantillas arc42 y NAF v4
    Dado el directorio "templates/architecture/" del framework
    Cuando las pruebas automatizadas inspeccionan todas las plantillas de arquitectura
    Entonces existen las plantillas de las secciones 1 a 12 con YAML frontmatter válido
