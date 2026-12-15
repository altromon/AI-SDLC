# language: es
# Source: specs/product/sb-042-fail-1-bounded-contexts-and-docs.md
@SB-042-FAIL-1-BOUNDED-CONTEXTS-AND-DOCS @automated @regression @UC-042-BOUNDED-CONTEXTS-AND-DOCS
Característica: Detección de Bounded Context con identificador no conforme a la taxonomía BC
  Escenario: Detección de Bounded Context con identificador no conforme a la taxonomía BC
    Dado un archivo en "product/bounded-contexts" cuyo ID no inicia con "BC-"
    Cuando se ejecuta la verificación de esquemas
    Entonces el validador reporta una infracción de esquema por ID inválido
