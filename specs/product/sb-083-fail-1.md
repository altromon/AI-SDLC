---
id: SB-083-FAIL-1
type: structured-behaviour
title: Reject Invalid YAML or Closed Schema Violation
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
covers-transition:
  lifecycle: LC-083-PDAC-LIFECYCLE
  transition: TR-VALIDATE
given:
  - a product artifact with YAML anchors, duplicate keys, or closed-schema violations
when: the PDaC v0.3 validation engine evaluates the artifact
then:
  - PRODUCT001-PRODUCT009 diagnostics are emitted with exit code 1
---

## Intent

[COVERS: FAIL-1]
Verifies fail-closed rejection of YAML hazards and closed-schema violations.

## Boundaries

Covers `[FAIL-1 -> PRE-1]` on `UC-083-PDAC-V03-CORE`.
