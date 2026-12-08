---
id: SB-083-PDAC-VALIDATION
type: structured-behaviour
title: PDaC v0.3 Validation Accepts Closed v1alpha2 Artifact
status: active
illustrates:
  - UC-083-PDAC-V03-CORE
covers-transition:
  lifecycle: LC-083-PDAC-LIFECYCLE
  transition: TR-ACCEPT
given:
  - "a product artifact with closed v1alpha2 frontmatter and homogeneous bilingual sections"
when: "the PDaC v0.3 validation engine evaluates the artifact"
then:
  - "the artifact transitions to ACTIVE with zero diagnostic errors"
---

## Behaviour

Validates closed `v1alpha2` frontmatter, safe YAML pre-lexing, and homogeneous bilingual sections.

## Intent

[COVERS: NOMINAL]

## Notes

Covers `TR-ACCEPT` on `LC-083-PDAC-LIFECYCLE`.
