---
id: FR-038-SECURITY-SUPPRESSION-AUDIT-001
type: functional-requirement
title: Validación de Supresiones Auditadas con Expiración y Generación de SUPPRESSIONS_AUDIT.md
status: active
derived-from:
  - UC-038-SECURITY-SUPPRESSION-AUDIT
verification:
  - scenario-ref: SB-038-NOMINAL-SECURITY-SUPPRESSION-AUDIT
  - scenario-ref: SB-038-FAIL-1-SECURITY-SUPPRESSION-AUDIT
uses-terms:
  - TERM-038-SECURITY-SUPPRESSION-AUDIT
---

## Requisito

Los motores de verificación de seguridad SAST y escaneo de credenciales DEBEN validar estrictamente los comentarios de supresión inline:
1. **Formato Obligatorio Estandarizado**: Los comentarios DEBEN cumplir con la estructura `// ai-sdlc:allow-sast rule="<ID>" reason="<TEXT>" expires="YYYY-MM-DD" approved-by="<ID>"` o su equivalente para secretos `// ai-sdlc:allow-secret rule="<ID>" reason="<TEXT>" expires="YYYY-MM-DD" approved-by="<ID>"`.
2. **Campos Requeridos**: Todo comentario de supresión DEBE contener obligatoriamente `reason`, `expires` (formato de fecha ISO `YYYY-MM-DD`) y `approved-by`. Supresiones sin estos campos o con formatos informales (`nosec`) son rechazadas.
3. **Control de Expiración en Tiempo Real**: Si la fecha `expires` es anterior a la fecha actual del sistema, la excepción se considera caducada y el hallazgo de seguridad debe bloquear el gate con código de salida 1.
4. **Inventario de Auditoría Consolidado**: Toda ejecución de verificación de seguridad DEBE generar o actualizar el reporte `reports/SUPPRESSIONS_AUDIT.md` detallando el censo de excepciones activas, caducadas e inválidas.

---

## Justificación

Formaliza `UC-038-SECURITY-SUPPRESSION-AUDIT` bajo el modelo determinista PDaC v0.3 (`UC -> TERM -> LC -> SB`) garantizando cobertura verificable sin Gherkin incrustado.
