---
id: FR-043-SARIF-SECURITY-REPORTING-001
type: functional-requirement
title: Generación de Reportes SARIF 2.1.0 para Verificaciones de Seguridad SAST y Secretos
status: active
derived-from:
  - UC-043-SARIF-SECURITY-REPORTING
verification:
  - scenario-ref: SB-043-NOMINAL-SARIF-SECURITY-REPORTING
  - scenario-ref: SB-043-FAIL-1-SARIF-SECURITY-REPORTING
uses-terms:
  - TERM-043-SARIF-SECURITY-REPORTING
---

## Requisito

El motor de seguridad y la CLI de AI-SDLC DEBEN soportar la generación de reportes en formato OASIS SARIF v2.1.0:
1. **Generador SARIF Estándar**: El paquete `@aisdlc/core` DEBE proveer un módulo generador (`sarif.ts`) que serialice hallazgos de SAST y secretos cumpliendo el esquema `$schema: "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json"` y versión `"2.1.0"`.
2. **Mapeo de Reglas y Severidades**: Las reglas de SAST (`SAST-001` a `007`) y de secretos expuestos DEBEN registrarse en `runs[].tool.driver.rules` con su identificador, nombres, descripciones y mapeo a taxonomías CWE/OWASP. Las severidades DEBEN normalizarse a los niveles SARIF (`error`, `warning`, `note`).
3. **Mapeo de Ubicaciones Físicas**: Cada hallazgo en `runs[].results` DEBE incluir `ruleId`, mensaje explicativo, nivel de severidad y objeto `locations` con ruta relativa en `artifactLocation.uri` y número de línea en `region.startLine`.
4. **Soporte CLI y Persistencia**: Los comandos `aisdlc verify sast`, `aisdlc verify secrets` y `aisdlc verify security` DEBEN soportar `--format sarif` y `--output <ruta>`. Asimismo, `aisdlc verify security` y `aisdlc verify all` DEBEN escribir por defecto el reporte `reports/security.sarif` en disco conservando la salida ejecutiva en consola.
5. **Paso en CI/CD**: El flujo `.github/workflows/ci.yml` DEBE incluir un paso que cargue el reporte SARIF generado a GitHub Code Scanning vía `github/codeql-action/upload-sarif`.

---

## Justificación

Formaliza `UC-043-SARIF-SECURITY-REPORTING` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
