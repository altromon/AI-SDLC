# language: en
# Source: specs/product/sb-095-nominal-output-token-optimization.md
@SB-095-NOMINAL-OUTPUT-TOKEN-OPTIMIZATION @automated @regression @UC-095-OUTPUT-TOKEN-OPTIMIZATION @BR-SPEC-TRACEABILITY-INVARIANT
Feature: Enforce Lean SDD Scaffolding, QA/Dev Test Boundaries, Targeted Per-File Quality Checks, and Compact Audits
  Scenario: Enforce Lean SDD Scaffolding, QA/Dev Test Boundaries, Targeted Per-File Quality Checks, and Compact Audits
    Given synchronized cross-IDE agent rules, skills, and SDD templates implementing TERM-095-OUTPUT-TOKEN-OPTIMIZATION
    And a workspace with valid source files under the repository root and canonical upstream requirement IDs
    When an agent scaffolds a change via aisdlc change new, runs targeted verification via aisdlc verify quality --files <paths...>, and follows the synchronized rules
    Then aisdlc verify quality --files analyzes only the specified workspace-confined files and exits with status 0 when thresholds pass, transitioning to OPTIMIZATION-COMPLIANT
    And aisdlc change new pre-populates compact SDD skeletons with upstream ID citations, forbids full implementation code blocks in design.md, and documents patch sizing for isolated changes touching at most 2 files
    And cross-IDE testing and agent templates enforce non-overlapping QA/Dev test ownership, parameterized test matrices, deterministic CLI offloading, surgical edit_file usage, and compact tabular audit findings without duplicate directives
