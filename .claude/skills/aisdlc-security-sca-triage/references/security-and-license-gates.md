# Security, Privacy & License Triage Reference

## Deterministic Exit Codes & PDaC v0.3 Alignment
- Exit Code `4`: Gate 11 (Secrets) or Gate 12 (SAST) CRITICAL/HIGH failure.
- Exit Code `5`: Gate 8 (Privacy/PII) CRITICAL/HIGH failure.
- Verify `QR`-aligned `SEC-REQ-*` / `PRIV-REQ-*` coverage via `npx aisdlc pdac recite` and `reports/verification-evidence.json`.

## SPDX License Policy Categories (`license-policy.yaml`)
- `ALLOW`: `MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `Unlicense`, `CC0-1.0`, `0BSD`.
- `REVIEW_REQUIRED`: Weak copyleft (`LGPL-*`, `MPL-2.0`, `EPL-2.0`).
- `DENY`: Strong viral copyleft (`GPL-*`, `AGPL-*`).
- `COMMERCIAL_APPROVAL_REQUIRED`: `SSPL-1.0`, `BSL-1.1`.
