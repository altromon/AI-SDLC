# language: en
# Source: specs/product/sb-083-fail-2.md
@SB-083-FAIL-2 @automated @regression @UC-083-PDAC-V03-CORE
Feature: Reject Mutating Migrate or Recite on Protected Branch
  Scenario: Reject Mutating Migrate or Recite on Protected Branch
    Given an active git branch matching main, master, release/*, or detached HEAD
    When aisdlc migrate or aisdlc pdac recite is invoked without dry-run
    Then execution aborts with exit code 1 before writing any file
