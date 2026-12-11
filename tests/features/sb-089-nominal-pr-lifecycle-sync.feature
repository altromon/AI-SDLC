# language: en
# Source: specs/product/sb-089-nominal-pr-lifecycle-sync.md
@SB-089-NOMINAL-PR-LIFECYCLE-SYNC @automated @regression @UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
Feature: Idempotently Synchronize the Living PR Lifecycle Tracker and Resumption Block from On-Disk SDD State
  Scenario: Idempotently Synchronize the Living PR Lifecycle Tracker and Resumption Block from On-Disk SDD State
    Given an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase
    And a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers
    When aisdlc pr sync updates the PR body from on-disk SDD state
    Then the command exits with status 0 and transitions to PR-LIFECYCLE-SYNCED
    And the marker-bounded block reflects the current phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE / Cloud Agent Resumption Block commands
    And all human-edited content and existing mandatory PR governance sections outside the markers remain byte-for-byte preserved
    And re-running aisdlc pr sync with unchanged SDD state produces byte-identical output
