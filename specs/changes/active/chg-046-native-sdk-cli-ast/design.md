---
id: DSG-CHG-046-NATIVE-SDK-CLI-AST
type: spec-design
change-id: CHG-046-NATIVE-SDK-CLI-AST
title: "Diseño Técnico: native-sdk-cli-ast"
version: "1.0.0"
schema-version: "1.0"
handoff: "HOF-CHG-046-NATIVE-SDK-CLI-AST"
architecture-component: "CMP-CORE"
enclave: "SEC-ENC-DMZ"
status: draft
contracts: []
citations:
  - id: FR-046-NATIVE-SDK-CLI-AST-001
    digest: sha256:7e8e8496fff76bdd6bb2da70088a49f90aa48d6712d2f29b0fd9926c12b516f3
    comment: Requerimiento funcional canónico asociado (Génesis CHG-046-NATIVE-SDK-CLI-AST)
pdac-scope: cited
---

# Diseño Técnico: CHG-046-NATIVE-SDK-CLI-AST

## 1. Mapeo Arquitectónico y Enclave Zero Trust
El componente se despliega en el enclave perimetral y materializa el servicio correspondiente.

## 2. Contratos de Datos e Interfaces
Detalle de DTOs, interfaces de servicio y esquemas de datos asociados a native-sdk-cli-ast.

## 3. Protocolos de Manejo de Errores y Mitigación
Gestión de excepciones, reintentos y respuestas ante anomalías.

## 4. Conformidad con la Política de Licencias (`license-policy.yaml`)
Todas las librerías empleadas en la implementación deben cumplir con las categorías permitidas en `license-policy.yaml`.

## 5. Historial de Revisiones

| Versión | Fecha | Autor | Descripción del Cambio | Referencia |
| :--- | :--- | :--- | :--- | :--- |
| **1.0.0** | 2026-10-30 | Agent Developer | Diseño técnico formal inicial | CHG-046-NATIVE-SDK-CLI-AST |
