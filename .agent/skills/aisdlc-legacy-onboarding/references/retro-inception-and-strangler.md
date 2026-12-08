# Legacy / Brownfield Retro-Inception Reference

## Read-Only Baseline Audit Commands
- Licenses & AST Quality: `npx aisdlc verify licenses` and `npx aisdlc report quality`
- Secrets & SAST: `npx aisdlc verify security` (exit code 4 = halt & rotate secrets immediately)
- Privacy & PII: `npx aisdlc verify privacy` (exit code 5 = PII in logs/prompts/seeds)

## Bounded Retro-Inception Rules (PDaC v0.3)
- Document only the system boundary (`ARCH-INTRO-001`, core `CMP-*`) and the specific domain under active evolution (`UC-*`, `TERM-*`, `LC-*`, `SB-*`, `FR-*` with `derived-from` and closed `v1alpha2` schemas).
- **Zero Drive-By Rewrites**: Never mass-refactor untouched legacy modules. Apply the Strangler / Boy Scout rule via governed SDD tasks (`TSK-*`).
- **Characterization First**: Capture existing behavior in `SB-*` / `LC-*` scenarios (never fenced Gherkin in `FR-*`), run `npx aisdlc pdac recite`, and upgrade legacy v4 specs with `npx aisdlc migrate` v5.0.0 before modifying logic.
