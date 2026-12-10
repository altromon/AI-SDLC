---
id: DSN-CHG-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
type: design-delta
title: "release-supply-chain-provenance"
version: 1.0.0
schema-version: "1.0"
status: draft
change-id: CHG-040-RELEASE-SUPPLY-CHAIN-PROVENANCE
citations:
  - id: FR-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-001
    digest: sha256:25bf9ecfd7cf0c385ce2d9d8a9fe99de8d1188821e18cb84c04e82804ebebdba
    comment: Citación de requirement
pdac-scope: cited
---

# Diseño de Implementación: CHG-040-RELEASE-SUPPLY-CHAIN-PROVENANCE

## 1. Arquitectura de Firma y Procedencia
```mermaid
flowchart TD
    Build["pnpm build"] --> ChangesetPublish["pnpm changeset publish --provenance"]
    ChangesetPublish --> CheckPublished{"¿Publicado?"}
    CheckPublished -- Sí --> Pack["pnpm pack tarballs -> release-artifacts/"]
    Pack --> CosignInstall["uses: sigstore/cosign-installer@v3"]
    CosignInstall --> CosignSign["cosign sign-blob keyless (OIDC)"]
    CosignSign --> SLSAAttest["uses: actions/attest-build-provenance@v2"]
    SLSAAttest --> GitHubRelease["Subir artefactos y bundles a GitHub Release"]
    CheckPublished -- No (PR creada) --> Done["Fin del Job"]
```

## 2. Invariantes de Seguridad
- Cero claves criptográficas estáticas o privadas almacenadas en secretos del repositorio (modelo Keyless con Sigstore Fulcio/Rekor).
- Autenticación OIDC efímera ligada exclusivamente al repositorio `altromon/AI-SDLC` y la rama `main`.
- Verificación simétrica y reproducible documentada en manuales operativos.
