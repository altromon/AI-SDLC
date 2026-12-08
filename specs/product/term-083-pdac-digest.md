---
id: TERM-083-PDAC-DIGEST
type: domain-term
title: RFC 0038 Raw-LF Content Digest
status: active
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definition

Lossless `latin1` byte-sequence SHA-256 digest (`sha256:<64-hex>`) computed after normalizing `\r\n` and `\r` to `\n`.

## Distinguish From

Differs from UTF-8 decoded or semantic-body-only SHA-256 hashes that strip frontmatter or comments.

## Usage

Used by `contentDigestBytes` across `pdac-graph.ts`, `bdd-runner.ts`, `diff-detector.ts`, and `aisdlc pdac recite`.
