---
id: SPEC-CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
type: delivery-spec
change-id: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
profile: minor
pdac-scope: cited
acceptance-format: gherkin
cucumber-tags:
  - "@CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE"
  - "@automated"
citations:
  - id: UC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
    digest: sha256:53edff09afd2e6979d4c912254a8f302740ef037a25fa826783efb4431a1c605
  - id: TERM-089-PR-LIFECYCLE-HANDOFF-TEMPLATE
    digest: sha256:8261fe958b2d0be5a80cacf899f52056f487af79aebcde05644a99e752109601
  - id: LC-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-LIFECYCLE
    digest: sha256:5cba3698ba79f37c2da22141883699652247c1ca81196c2e2ad7577155a4e79a
  - id: SB-089-NOMINAL-PR-LIFECYCLE-SYNC
    digest: sha256:60809c0e9ed1db2aa3e4f9825198e4a4c9477fceec48267d5e48980506880dbd
  - id: SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD
    digest: sha256:721485519f16d8c48066246bfe364548b3e3b87cc93b32b7fa8e2c70b57ff24d
  - id: FR-089-PR-LIFECYCLE-HANDOFF-TEMPLATE-001
    digest: sha256:53a0915a01717346c232871824b6ec16fe2d268da4148af4ccde788fca65d929
---

# Delivery Specification: CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE

## 1. Functional Behavior Scenarios (BDD Gherkin)

```gherkin
@CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE @functional @automated
Feature: Living Pull Request Lifecycle Tracker and Cross-IDE Resumption Block via aisdlc pr sync
  As an AI-SDLC engineer or autonomous agent
  I want Pull Request templates and active PR bodies to maintain a deterministic marker-bounded lifecycle tracker and Cross-IDE resumption block synchronized from on-disk SDD state
  So that any cloud agent or IDE session can resume an in-flight change without losing phase state or clobbering human-edited PR governance sections

  @nominal @SB-089-NOMINAL-PR-LIFECYCLE-SYNC
  Scenario: Idempotently synchronize the living PR lifecycle tracker without clobbering human edits
    Given an active SDD change on disk with valid handoff.yaml, tasks.md, working branch, and current workflow phase
    And a PR body containing human-edited governance sections and valid AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END markers
    When "aisdlc pr sync" updates the PR body from on-disk SDD state
    Then the command exits with status 0 and transitions to "PR-LIFECYCLE-SYNCED"
    And the marker-bounded block reflects the phase progression table, CHG-*, HOF-*, UC-*, friction profile, working branch, active TSK-*, checkpoint statuses, next recommended specialist role, and Cross-IDE resumption commands
    And all human-edited content and mandatory PR governance sections outside the markers remain byte-for-byte preserved
    And re-running "aisdlc pr sync" with unchanged SDD state produces byte-identical output

  @boundary
  Scenario: Insert lifecycle block cleanly when markers are absent and sanitize raw HTML comment delimiters
    Given an active SDD change whose metadata contains raw HTML comment delimiters "<!--" or "-->"
    And a PR body file inside the workspace root with no AI-SDLC-LIFECYCLE markers yet
    When "aisdlc pr sync" updates the PR body file
    Then the lifecycle block is inserted with a single well-ordered AI-SDLC-LIFECYCLE-START / AI-SDLC-LIFECYCLE-END pair
    And dynamic metadata fields inside the block contain no unescaped HTML comment delimiters
    And all pre-existing PR body sections remain intact

  @invalid @SB-089-FAIL-1-PR-LIFECYCLE-SYNC-GUARD
  Scenario Outline: Block aisdlc pr sync fail-closed on path traversal, missing SDD state, or malformed lifecycle markers
    Given an "aisdlc pr sync" invocation triggering "<violation>"
    When "aisdlc pr sync" validates the inputs, SDD state, and target marker boundaries
    Then the command transitions to "PR-LIFECYCLE-BLOCKED" and exits with a non-zero exit code
    And a deterministic diagnostic explains "<violation>"
    And no target file is modified or truncated on disk

    Examples:
      | violation             |
      | path traversal        |
      | missing SDD state     |
      | unpaired markers      |
      | inverted markers      |
      | duplicated markers    |
```

---

## 2. Cybersecurity and Mitigation Scenarios (Abuse Scenarios)

```gherkin
@CHG-089-PR-LIFECYCLE-HANDOFF-TEMPLATE @security @mitigation @automated
Feature: Workspace Path Confinement and Marker-Boundary Injection Defense for aisdlc pr sync
  As an AI-SDLC security reviewer
  I want aisdlc pr sync to confine all target file operations inside the workspace root and sanitize HTML comment delimiters in dynamic SDD fields
  So that untrusted file paths or crafted SDD metadata cannot escape the repository or corrupt PR marker boundaries

  @security @mitigation
  Scenario Outline: Reject unsafe target paths outside the workspace root or inside .git
    Given a workspace with a confined repository root
    When "aisdlc pr sync" is invoked with "--update-file" targeting "<unsafe_path>"
    Then path confinement rejects the target with "PR-LIFECYCLE-BLOCKED" and a non-zero exit code
    And no file outside the workspace root or inside ".git/" is read or modified

    Examples:
      | unsafe_path              |
      | ../../outside-pr-body.md |
      | .git/hooks/pre-commit    |
```
