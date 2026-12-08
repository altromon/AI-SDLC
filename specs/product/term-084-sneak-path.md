---
id: TERM-084-SNEAK-PATH
type: domain-term
title: Domain Lifecycle Sneak Path
status: draft
defined-in: BC-AI-SDLC-GOVERNANCE
---

## Definition

An invalid `(state, trigger)` pair in an active Domain Lifecycle (`LC-*`) computed deterministically as the Cartesian complement `(non-terminal states × triggers) \ declared transitions`, compiled into a `@LC-* @invalid @sneak-path` `Scenario Outline` in generated `.feature` files.

## Distinguish From

Differs from valid declared transitions in `LC-*.transitions[]` (which are covered by `SB-*` `covers-transition` bindings) and from terminal states (which have no outgoing valid transitions by definition).

## Usage

Computed by `aisdlc gherkin extract` for every active `LC-*` artifact so that state-machine implementations are deterministically tested against illegal transitions.
