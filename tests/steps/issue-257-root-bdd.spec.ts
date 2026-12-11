// Traceability: FR-009-RUNTIME-OBSERVABILITY-001 FR-043-SARIF-SECURITY-REPORTING-001 FR-073-EXECUTABLE-STRICT-CODING-RULES-001 FR-074-POLYGLOT-LINTER-VERIFY-ALL-001
import * as path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { appendVerificationEvidenceResults, BddStepRegistry, contentDigestFile, executeBddFeature } from "../../packages/core/src/index.js";
import { registerSteps as register_0 } from "./lc-025-structured-json-verify-lifecycle.steps.js";
import { registerSteps as register_1 } from "./lc-026-agent-native-configs-lifecycle.steps.js";
import { registerSteps as register_2 } from "./lc-027-env-output-json-lifecycle.steps.js";
import { registerSteps as register_3 } from "./lc-028-native-mcp-server-lifecycle.steps.js";
import { registerSteps as register_4 } from "./lc-029-expert-user-agent-lifecycle.steps.js";
import { registerSteps as register_5 } from "./lc-030-init-agent-scaffolding-lifecycle.steps.js";
import { registerSteps as register_6 } from "./lc-031-workflow-agent-handoff-lifecycle.steps.js";
import { registerSteps as register_7 } from "./lc-033-architecture-templates-lifecycle.steps.js";
import { registerSteps as register_8 } from "./lc-036-quality-baseline-ratchet-lifecycle.steps.js";
import { registerSteps as register_9 } from "./lc-037-sdd-integrate-concurrency-lifecycle.steps.js";
import { registerSteps as register_10 } from "./lc-038-security-suppression-audit-lifecycle.steps.js";
import { registerSteps as register_11 } from "./lc-039-sca-vulnerability-detection-lifecycle.steps.js";
import { registerSteps as register_12 } from "./lc-040-release-supply-chain-provenance-lifecycle.steps.js";
import { registerSteps as register_13 } from "./lc-041-bounded-context-template-lifecycle.steps.js";
import { registerSteps as register_14 } from "./lc-042-bounded-contexts-and-docs-lifecycle.steps.js";
import { registerSteps as register_15 } from "./lc-043-sarif-security-reporting-lifecycle.steps.js";
import { registerSteps as register_16 } from "./lc-047-mcp-server-hardening-dlp-lifecycle.steps.js";
import { registerSteps as register_17 } from "./lc-051-regulatory-compliance-bundle-lifecycle.steps.js";
import { registerSteps as register_18 } from "./lc-052-cli-doctor-lifecycle.steps.js";
import { registerSteps as register_19 } from "./lc-053-cli-migrate-lifecycle.steps.js";
import { registerSteps as register_20 } from "./lc-057-sarif-sast-ingestion-lifecycle.steps.js";
import { registerSteps as register_21 } from "./lc-058-polyglot-pii-logging-lifecycle.steps.js";
import { registerSteps as register_22 } from "./lc-059-polyglot-cli-orchestration-lifecycle.steps.js";
import { registerSteps as register_23 } from "./lc-060-doctor-security-tools-lifecycle.steps.js";
import { registerSteps as register_24 } from "./lc-061-increment-profile-and-semver-guard-lifecycle.steps.js";
import { registerSteps as register_25 } from "./lc-070-bdd-step-language-sync-lifecycle.steps.js";
import { registerSteps as register_26 } from "./lc-073-executable-strict-coding-rules-lifecycle.steps.js";
import { registerSteps as register_27 } from "./lc-074-polyglot-linter-verify-all-lifecycle.steps.js";
import { registerSteps as register_28 } from "./lc-076-gherkin-resolver-mcp-parity-lifecycle.steps.js";
import { registerSteps as register_29 } from "./lc-077-polyglot-verify-parity-lifecycle.steps.js";
import { registerSteps as register_30 } from "./lc-078-inspector-code-graph-lifecycle.steps.js";
import { registerSteps as register_31 } from "./lc-079-sca-recursive-doctor-toolchains-lifecycle.steps.js";
import { registerSteps as register_32 } from "./lc-080-align-skills-agent-templates-prose-digests-lifecycle.steps.js";
import { registerSteps as register_33 } from "./lc-081-unify-yaml-frontmatter-citations-lifecycle.steps.js";
import { registerSteps as register_34 } from "./lc-obs-runtime-observability-lifecycle.steps.js";
import { registerSteps as register_35 } from "./sb-025-fail-1-structured-json-verify.steps.js";
import { registerSteps as register_36 } from "./sb-025-nominal-structured-json-verify.steps.js";
import { registerSteps as register_37 } from "./sb-026-fail-1-agent-native-configs.steps.js";
import { registerSteps as register_38 } from "./sb-026-nominal-agent-native-configs.steps.js";
import { registerSteps as register_39 } from "./sb-027-fail-1-env-output-json.steps.js";
import { registerSteps as register_40 } from "./sb-027-fail-1-normalize-ide-rulesets.steps.js";
import { registerSteps as register_41 } from "./sb-027-nominal-env-output-json.steps.js";
import { registerSteps as register_42 } from "./sb-027-nominal-normalize-ide-rulesets.steps.js";
import { registerSteps as register_43 } from "./sb-028-fail-1-native-mcp-server.steps.js";
import { registerSteps as register_44 } from "./sb-028-nominal-native-mcp-server.steps.js";
import { registerSteps as register_45 } from "./sb-029-fail-1-expert-user-agent.steps.js";
import { registerSteps as register_46 } from "./sb-029-nominal-expert-user-agent.steps.js";
import { registerSteps as register_47 } from "./sb-030-fail-1-init-agent-scaffolding.steps.js";
import { registerSteps as register_48 } from "./sb-030-nominal-init-agent-scaffolding.steps.js";
import { registerSteps as register_49 } from "./sb-031-fail-1-workflow-agent-handoff.steps.js";
import { registerSteps as register_50 } from "./sb-031-nominal-workflow-agent-handoff.steps.js";
import { registerSteps as register_51 } from "./sb-033-fail-1-architecture-templates.steps.js";
import { registerSteps as register_52 } from "./sb-033-nominal-architecture-templates.steps.js";
import { registerSteps as register_53 } from "./sb-036-fail-1-quality-baseline-ratchet.steps.js";
import { registerSteps as register_54 } from "./sb-036-nominal-quality-baseline-ratchet.steps.js";
import { registerSteps as register_55 } from "./sb-037-fail-1-sdd-integrate-concurrency.steps.js";
import { registerSteps as register_56 } from "./sb-037-nominal-sdd-integrate-concurrency.steps.js";
import { registerSteps as register_57 } from "./sb-038-fail-1-security-suppression-audit.steps.js";
import { registerSteps as register_58 } from "./sb-038-nominal-security-suppression-audit.steps.js";
import { registerSteps as register_59 } from "./sb-039-fail-1-sca-vulnerability-detection.steps.js";
import { registerSteps as register_60 } from "./sb-039-nominal-sca-vulnerability-detection.steps.js";
import { registerSteps as register_61 } from "./sb-040-fail-1-release-supply-chain-provenance.steps.js";
import { registerSteps as register_62 } from "./sb-040-nominal-release-supply-chain-provenance.steps.js";
import { registerSteps as register_63 } from "./sb-041-fail-1-bounded-context-template.steps.js";
import { registerSteps as register_64 } from "./sb-041-nominal-bounded-context-template.steps.js";
import { registerSteps as register_65 } from "./sb-042-fail-1-bounded-contexts-and-docs.steps.js";
import { registerSteps as register_66 } from "./sb-042-nominal-bounded-contexts-and-docs.steps.js";
import { registerSteps as register_67 } from "./sb-043-fail-1-sarif-security-reporting.steps.js";
import { registerSteps as register_68 } from "./sb-043-nominal-sarif-security-reporting.steps.js";
import { registerSteps as register_69 } from "./sb-044-fail-1-reproducibility-canonical-ordering.steps.js";
import { registerSteps as register_70 } from "./sb-044-nominal-reproducibility-canonical-ordering.steps.js";
import { registerSteps as register_71 } from "./sb-045-fail-1-pdac-schema-fail-closed.steps.js";
import { registerSteps as register_72 } from "./sb-045-nominal-pdac-schema-fail-closed.steps.js";
import { registerSteps as register_73 } from "./sb-046-fail-1-native-sdk-cli-ast.steps.js";
import { registerSteps as register_74 } from "./sb-046-nominal-native-sdk-cli-ast.steps.js";
import { registerSteps as register_75 } from "./sb-047-fail-1-mcp-server-hardening-dlp.steps.js";
import { registerSteps as register_76 } from "./sb-047-nominal-mcp-server-hardening-dlp.steps.js";
import { registerSteps as register_77 } from "./sb-050-fail-1-ide-agent-tools-mcp.steps.js";
import { registerSteps as register_78 } from "./sb-050-nominal-ide-agent-tools-mcp.steps.js";
import { registerSteps as register_79 } from "./sb-051-fail-1-regulatory-compliance-bundle.steps.js";
import { registerSteps as register_80 } from "./sb-051-nominal-regulatory-compliance-bundle.steps.js";
import { registerSteps as register_81 } from "./sb-051b-fail-1-gherkin-polyglot-scaffold.steps.js";
import { registerSteps as register_82 } from "./sb-051b-nominal-gherkin-polyglot-scaffold.steps.js";
import { registerSteps as register_83 } from "./sb-052-fail-1-cli-doctor.steps.js";
import { registerSteps as register_84 } from "./sb-052-nominal-cli-doctor.steps.js";
import { registerSteps as register_85 } from "./sb-053-fail-1-cli-migrate.steps.js";
import { registerSteps as register_86 } from "./sb-053-nominal-cli-migrate.steps.js";
import { registerSteps as register_87 } from "./sb-057-fail-1-sarif-sast-ingestion.steps.js";
import { registerSteps as register_88 } from "./sb-057-nominal-sarif-sast-ingestion.steps.js";
import { registerSteps as register_89 } from "./sb-058-fail-1-polyglot-pii-logging.steps.js";
import { registerSteps as register_90 } from "./sb-058-nominal-polyglot-pii-logging.steps.js";
import { registerSteps as register_91 } from "./sb-059-fail-1-polyglot-cli-orchestration.steps.js";
import { registerSteps as register_92 } from "./sb-059-nominal-polyglot-cli-orchestration.steps.js";
import { registerSteps as register_93 } from "./sb-060-fail-1-doctor-security-tools.steps.js";
import { registerSteps as register_94 } from "./sb-060-nominal-doctor-security-tools.steps.js";
import { registerSteps as register_95 } from "./sb-061-fail-1-increment-profile-and-semver-guard.steps.js";
import { registerSteps as register_96 } from "./sb-061-nominal-increment-profile-and-semver-guard.steps.js";
import { registerSteps as register_97 } from "./sb-070-fail-1-bdd-step-language-sync.steps.js";
import { registerSteps as register_98 } from "./sb-070-nominal-bdd-step-language-sync.steps.js";
import { registerSteps as register_99 } from "./sb-073-fail-1-executable-strict-coding-rules.steps.js";
import { registerSteps as register_100 } from "./sb-073-nominal-executable-strict-coding-rules.steps.js";
import { registerSteps as register_101 } from "./sb-074-fail-1-polyglot-linter-verify-all.steps.js";
import { registerSteps as register_102 } from "./sb-074-nominal-polyglot-linter-verify-all.steps.js";
import { registerSteps as register_103 } from "./sb-076-fail-1-gherkin-resolver-mcp-parity.steps.js";
import { registerSteps as register_104 } from "./sb-076-nominal-gherkin-resolver-mcp-parity.steps.js";
import { registerSteps as register_105 } from "./sb-077-fail-1-polyglot-verify-parity.steps.js";
import { registerSteps as register_106 } from "./sb-077-nominal-polyglot-verify-parity.steps.js";
import { registerSteps as register_107 } from "./sb-078-fail-1-inspector-code-graph.steps.js";
import { registerSteps as register_108 } from "./sb-078-nominal-inspector-code-graph.steps.js";
import { registerSteps as register_109 } from "./sb-079-fail-1-sca-recursive-doctor-toolchains.steps.js";
import { registerSteps as register_110 } from "./sb-079-nominal-sca-recursive-doctor-toolchains.steps.js";
import { registerSteps as register_111 } from "./sb-080-fail-1-align-skills-agent-templates-prose-digests.steps.js";
import { registerSteps as register_112 } from "./sb-080-nominal-align-skills-agent-templates-prose-digests.steps.js";
import { registerSteps as register_113 } from "./sb-081-fail-1-unify-yaml-frontmatter-citations.steps.js";
import { registerSteps as register_114 } from "./sb-081-nominal-unify-yaml-frontmatter-citations.steps.js";
import { registerSteps as register_115 } from "./sb-obs-fail-1-runtime-observability.steps.js";
import { registerSteps as register_116 } from "./sb-obs-nominal-runtime-observability.steps.js";

interface BddSuiteSpec {
  id: string;
  featureRel: string;
  specRel: string;
  citationId: string;
  register: (registry: BddStepRegistry) => void;
}

const ROOT_DIR = path.resolve(__dirname, "../..");

const ISSUE_257_BDD_SPECS: readonly BddSuiteSpec[] = [
  { id: "LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE", featureRel: "tests/features/lc-025-structured-json-verify-lifecycle.feature", specRel: "specs/product/lc-025-structured-json-verify-lifecycle.md", citationId: "LC-025-STRUCTURED-JSON-VERIFY-LIFECYCLE", register: register_0 },
  { id: "LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE", featureRel: "tests/features/lc-026-agent-native-configs-lifecycle.feature", specRel: "specs/product/lc-026-agent-native-configs-lifecycle.md", citationId: "LC-026-AGENT-NATIVE-CONFIGS-LIFECYCLE", register: register_1 },
  { id: "LC-027-ENV-OUTPUT-JSON-LIFECYCLE", featureRel: "tests/features/lc-027-env-output-json-lifecycle.feature", specRel: "specs/product/lc-027-env-output-json-lifecycle.md", citationId: "LC-027-ENV-OUTPUT-JSON-LIFECYCLE", register: register_2 },
  { id: "LC-028-NATIVE-MCP-SERVER-LIFECYCLE", featureRel: "tests/features/lc-028-native-mcp-server-lifecycle.feature", specRel: "specs/product/lc-028-native-mcp-server-lifecycle.md", citationId: "LC-028-NATIVE-MCP-SERVER-LIFECYCLE", register: register_3 },
  { id: "LC-029-EXPERT-USER-AGENT-LIFECYCLE", featureRel: "tests/features/lc-029-expert-user-agent-lifecycle.feature", specRel: "specs/product/lc-029-expert-user-agent-lifecycle.md", citationId: "LC-029-EXPERT-USER-AGENT-LIFECYCLE", register: register_4 },
  { id: "LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE", featureRel: "tests/features/lc-030-init-agent-scaffolding-lifecycle.feature", specRel: "specs/product/lc-030-init-agent-scaffolding-lifecycle.md", citationId: "LC-030-INIT-AGENT-SCAFFOLDING-LIFECYCLE", register: register_5 },
  { id: "LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE", featureRel: "tests/features/lc-031-workflow-agent-handoff-lifecycle.feature", specRel: "specs/product/lc-031-workflow-agent-handoff-lifecycle.md", citationId: "LC-031-WORKFLOW-AGENT-HANDOFF-LIFECYCLE", register: register_6 },
  { id: "LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE", featureRel: "tests/features/lc-033-architecture-templates-lifecycle.feature", specRel: "specs/product/lc-033-architecture-templates-lifecycle.md", citationId: "LC-033-ARCHITECTURE-TEMPLATES-LIFECYCLE", register: register_7 },
  { id: "LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE", featureRel: "tests/features/lc-036-quality-baseline-ratchet-lifecycle.feature", specRel: "specs/product/lc-036-quality-baseline-ratchet-lifecycle.md", citationId: "LC-036-QUALITY-BASELINE-RATCHET-LIFECYCLE", register: register_8 },
  { id: "LC-037-SDD-INTEGRATE-CONCURRENCY-LIFECYCLE", featureRel: "tests/features/lc-037-sdd-integrate-concurrency-lifecycle.feature", specRel: "specs/product/lc-037-sdd-integrate-concurrency-lifecycle.md", citationId: "LC-037-SDD-INTEGRATE-CONCURRENCY-LIFECYCLE", register: register_9 },
  { id: "LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE", featureRel: "tests/features/security/lc-038-security-suppression-audit-lifecycle.feature", specRel: "specs/product/lc-038-security-suppression-audit-lifecycle.md", citationId: "LC-038-SECURITY-SUPPRESSION-AUDIT-LIFECYCLE", register: register_10 },
  { id: "LC-039-SCA-VULNERABILITY-DETECTION-LIFECYCLE", featureRel: "tests/features/lc-039-sca-vulnerability-detection-lifecycle.feature", specRel: "specs/product/lc-039-sca-vulnerability-detection-lifecycle.md", citationId: "LC-039-SCA-VULNERABILITY-DETECTION-LIFECYCLE", register: register_11 },
  { id: "LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE", featureRel: "tests/features/lc-040-release-supply-chain-provenance-lifecycle.feature", specRel: "specs/product/lc-040-release-supply-chain-provenance-lifecycle.md", citationId: "LC-040-RELEASE-SUPPLY-CHAIN-PROVENANCE-LIFECYCLE", register: register_12 },
  { id: "LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE", featureRel: "tests/features/lc-041-bounded-context-template-lifecycle.feature", specRel: "specs/product/lc-041-bounded-context-template-lifecycle.md", citationId: "LC-041-BOUNDED-CONTEXT-TEMPLATE-LIFECYCLE", register: register_13 },
  { id: "LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE", featureRel: "tests/features/lc-042-bounded-contexts-and-docs-lifecycle.feature", specRel: "specs/product/lc-042-bounded-contexts-and-docs-lifecycle.md", citationId: "LC-042-BOUNDED-CONTEXTS-AND-DOCS-LIFECYCLE", register: register_14 },
  { id: "LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE", featureRel: "tests/features/security/lc-043-sarif-security-reporting-lifecycle.feature", specRel: "specs/product/lc-043-sarif-security-reporting-lifecycle.md", citationId: "LC-043-SARIF-SECURITY-REPORTING-LIFECYCLE", register: register_15 },
  { id: "LC-047-MCP-SERVER-HARDENING-DLP-LIFECYCLE", featureRel: "tests/features/lc-047-mcp-server-hardening-dlp-lifecycle.feature", specRel: "specs/product/lc-047-mcp-server-hardening-dlp-lifecycle.md", citationId: "LC-047-MCP-SERVER-HARDENING-DLP-LIFECYCLE", register: register_16 },
  { id: "LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE", featureRel: "tests/features/lc-051-regulatory-compliance-bundle-lifecycle.feature", specRel: "specs/product/lc-051-regulatory-compliance-bundle-lifecycle.md", citationId: "LC-051-REGULATORY-COMPLIANCE-BUNDLE-LIFECYCLE", register: register_17 },
  { id: "LC-052-CLI-DOCTOR-LIFECYCLE", featureRel: "tests/features/lc-052-cli-doctor-lifecycle.feature", specRel: "specs/product/lc-052-cli-doctor-lifecycle.md", citationId: "LC-052-CLI-DOCTOR-LIFECYCLE", register: register_18 },
  { id: "LC-053-CLI-MIGRATE-LIFECYCLE", featureRel: "tests/features/lc-053-cli-migrate-lifecycle.feature", specRel: "specs/product/lc-053-cli-migrate-lifecycle.md", citationId: "LC-053-CLI-MIGRATE-LIFECYCLE", register: register_19 },
  { id: "LC-057-SARIF-SAST-INGESTION-LIFECYCLE", featureRel: "tests/features/lc-057-sarif-sast-ingestion-lifecycle.feature", specRel: "specs/product/lc-057-sarif-sast-ingestion-lifecycle.md", citationId: "LC-057-SARIF-SAST-INGESTION-LIFECYCLE", register: register_20 },
  { id: "LC-058-POLYGLOT-PII-LOGGING-LIFECYCLE", featureRel: "tests/features/lc-058-polyglot-pii-logging-lifecycle.feature", specRel: "specs/product/lc-058-polyglot-pii-logging-lifecycle.md", citationId: "LC-058-POLYGLOT-PII-LOGGING-LIFECYCLE", register: register_21 },
  { id: "LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE", featureRel: "tests/features/lc-059-polyglot-cli-orchestration-lifecycle.feature", specRel: "specs/product/lc-059-polyglot-cli-orchestration-lifecycle.md", citationId: "LC-059-POLYGLOT-CLI-ORCHESTRATION-LIFECYCLE", register: register_22 },
  { id: "LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE", featureRel: "tests/features/security/lc-060-doctor-security-tools-lifecycle.feature", specRel: "specs/product/lc-060-doctor-security-tools-lifecycle.md", citationId: "LC-060-DOCTOR-SECURITY-TOOLS-LIFECYCLE", register: register_23 },
  { id: "LC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-LIFECYCLE", featureRel: "tests/features/lc-061-increment-profile-and-semver-guard-lifecycle.feature", specRel: "specs/product/lc-061-increment-profile-and-semver-guard-lifecycle.md", citationId: "LC-061-INCREMENT-PROFILE-AND-SEMVER-GUARD-LIFECYCLE", register: register_24 },
  { id: "LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE", featureRel: "tests/features/lc-070-bdd-step-language-sync-lifecycle.feature", specRel: "specs/product/lc-070-bdd-step-language-sync-lifecycle.md", citationId: "LC-070-BDD-STEP-LANGUAGE-SYNC-LIFECYCLE", register: register_25 },
  { id: "LC-073-EXECUTABLE-STRICT-CODING-RULES-LIFECYCLE", featureRel: "tests/features/lc-073-executable-strict-coding-rules-lifecycle.feature", specRel: "specs/product/lc-073-executable-strict-coding-rules-lifecycle.md", citationId: "LC-073-EXECUTABLE-STRICT-CODING-RULES-LIFECYCLE", register: register_26 },
  { id: "LC-074-POLYGLOT-LINTER-VERIFY-ALL-LIFECYCLE", featureRel: "tests/features/lc-074-polyglot-linter-verify-all-lifecycle.feature", specRel: "specs/product/lc-074-polyglot-linter-verify-all-lifecycle.md", citationId: "LC-074-POLYGLOT-LINTER-VERIFY-ALL-LIFECYCLE", register: register_27 },
  { id: "LC-076-GHERKIN-RESOLVER-MCP-PARITY-LIFECYCLE", featureRel: "tests/features/lc-076-gherkin-resolver-mcp-parity-lifecycle.feature", specRel: "specs/product/lc-076-gherkin-resolver-mcp-parity-lifecycle.md", citationId: "LC-076-GHERKIN-RESOLVER-MCP-PARITY-LIFECYCLE", register: register_28 },
  { id: "LC-077-POLYGLOT-VERIFY-PARITY-LIFECYCLE", featureRel: "tests/features/lc-077-polyglot-verify-parity-lifecycle.feature", specRel: "specs/product/lc-077-polyglot-verify-parity-lifecycle.md", citationId: "LC-077-POLYGLOT-VERIFY-PARITY-LIFECYCLE", register: register_29 },
  { id: "LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE", featureRel: "tests/features/lc-078-inspector-code-graph-lifecycle.feature", specRel: "specs/product/lc-078-inspector-code-graph-lifecycle.md", citationId: "LC-078-INSPECTOR-CODE-GRAPH-LIFECYCLE", register: register_30 },
  { id: "LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE", featureRel: "tests/features/lc-079-sca-recursive-doctor-toolchains-lifecycle.feature", specRel: "specs/product/lc-079-sca-recursive-doctor-toolchains-lifecycle.md", citationId: "LC-079-SCA-RECURSIVE-DOCTOR-TOOLCHAINS-LIFECYCLE", register: register_31 },
  { id: "LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE", featureRel: "tests/features/lc-080-align-skills-agent-templates-prose-digests-lifecycle.feature", specRel: "specs/product/lc-080-align-skills-agent-templates-prose-digests-lifecycle.md", citationId: "LC-080-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS-LIFECYCLE", register: register_32 },
  { id: "LC-081-UNIFY-YAML-FRONTMATTER-CITATIONS-LIFECYCLE", featureRel: "tests/features/lc-081-unify-yaml-frontmatter-citations-lifecycle.feature", specRel: "specs/product/lc-081-unify-yaml-frontmatter-citations-lifecycle.md", citationId: "LC-081-UNIFY-YAML-FRONTMATTER-CITATIONS-LIFECYCLE", register: register_33 },
  { id: "LC-OBS-RUNTIME-OBSERVABILITY-LIFECYCLE", featureRel: "tests/features/lc-obs-runtime-observability-lifecycle.feature", specRel: "specs/product/lc-obs-runtime-observability-lifecycle.md", citationId: "LC-OBS-RUNTIME-OBSERVABILITY-LIFECYCLE", register: register_34 },
  { id: "SB-025-FAIL-1-STRUCTURED-JSON-VERIFY", featureRel: "tests/features/sb-025-fail-1-structured-json-verify.feature", specRel: "specs/product/sb-025-fail-1-structured-json-verify.md", citationId: "SB-025-FAIL-1-STRUCTURED-JSON-VERIFY", register: register_35 },
  { id: "SB-025-NOMINAL-STRUCTURED-JSON-VERIFY", featureRel: "tests/features/sb-025-nominal-structured-json-verify.feature", specRel: "specs/product/sb-025-nominal-structured-json-verify.md", citationId: "SB-025-NOMINAL-STRUCTURED-JSON-VERIFY", register: register_36 },
  { id: "SB-026-FAIL-1-AGENT-NATIVE-CONFIGS", featureRel: "tests/features/sb-026-fail-1-agent-native-configs.feature", specRel: "specs/product/sb-026-fail-1-agent-native-configs.md", citationId: "SB-026-FAIL-1-AGENT-NATIVE-CONFIGS", register: register_37 },
  { id: "SB-026-NOMINAL-AGENT-NATIVE-CONFIGS", featureRel: "tests/features/sb-026-nominal-agent-native-configs.feature", specRel: "specs/product/sb-026-nominal-agent-native-configs.md", citationId: "SB-026-NOMINAL-AGENT-NATIVE-CONFIGS", register: register_38 },
  { id: "SB-027-FAIL-1-ENV-OUTPUT-JSON", featureRel: "tests/features/sb-027-fail-1-env-output-json.feature", specRel: "specs/product/sb-027-fail-1-env-output-json.md", citationId: "SB-027-FAIL-1-ENV-OUTPUT-JSON", register: register_39 },
  { id: "SB-027-FAIL-1-NORMALIZE-IDE-RULESETS", featureRel: "tests/features/sb-027-fail-1-normalize-ide-rulesets.feature", specRel: "specs/product/sb-027-fail-1-normalize-ide-rulesets.md", citationId: "SB-027-FAIL-1-NORMALIZE-IDE-RULESETS", register: register_40 },
  { id: "SB-027-NOMINAL-ENV-OUTPUT-JSON", featureRel: "tests/features/sb-027-nominal-env-output-json.feature", specRel: "specs/product/sb-027-nominal-env-output-json.md", citationId: "SB-027-NOMINAL-ENV-OUTPUT-JSON", register: register_41 },
  { id: "SB-027-NOMINAL-NORMALIZE-IDE-RULESETS", featureRel: "tests/features/sb-027-nominal-normalize-ide-rulesets.feature", specRel: "specs/product/sb-027-nominal-normalize-ide-rulesets.md", citationId: "SB-027-NOMINAL-NORMALIZE-IDE-RULESETS", register: register_42 },
  { id: "SB-028-FAIL-1-NATIVE-MCP-SERVER", featureRel: "tests/features/sb-028-fail-1-native-mcp-server.feature", specRel: "specs/product/sb-028-fail-1-native-mcp-server.md", citationId: "SB-028-FAIL-1-NATIVE-MCP-SERVER", register: register_43 },
  { id: "SB-028-NOMINAL-NATIVE-MCP-SERVER", featureRel: "tests/features/sb-028-nominal-native-mcp-server.feature", specRel: "specs/product/sb-028-nominal-native-mcp-server.md", citationId: "SB-028-NOMINAL-NATIVE-MCP-SERVER", register: register_44 },
  { id: "SB-029-FAIL-1-EXPERT-USER-AGENT", featureRel: "tests/features/sb-029-fail-1-expert-user-agent.feature", specRel: "specs/product/sb-029-fail-1-expert-user-agent.md", citationId: "SB-029-FAIL-1-EXPERT-USER-AGENT", register: register_45 },
  { id: "SB-029-NOMINAL-EXPERT-USER-AGENT", featureRel: "tests/features/sb-029-nominal-expert-user-agent.feature", specRel: "specs/product/sb-029-nominal-expert-user-agent.md", citationId: "SB-029-NOMINAL-EXPERT-USER-AGENT", register: register_46 },
  { id: "SB-030-FAIL-1-INIT-AGENT-SCAFFOLDING", featureRel: "tests/features/sb-030-fail-1-init-agent-scaffolding.feature", specRel: "specs/product/sb-030-fail-1-init-agent-scaffolding.md", citationId: "SB-030-FAIL-1-INIT-AGENT-SCAFFOLDING", register: register_47 },
  { id: "SB-030-NOMINAL-INIT-AGENT-SCAFFOLDING", featureRel: "tests/features/sb-030-nominal-init-agent-scaffolding.feature", specRel: "specs/product/sb-030-nominal-init-agent-scaffolding.md", citationId: "SB-030-NOMINAL-INIT-AGENT-SCAFFOLDING", register: register_48 },
  { id: "SB-031-FAIL-1-WORKFLOW-AGENT-HANDOFF", featureRel: "tests/features/sb-031-fail-1-workflow-agent-handoff.feature", specRel: "specs/product/sb-031-fail-1-workflow-agent-handoff.md", citationId: "SB-031-FAIL-1-WORKFLOW-AGENT-HANDOFF", register: register_49 },
  { id: "SB-031-NOMINAL-WORKFLOW-AGENT-HANDOFF", featureRel: "tests/features/sb-031-nominal-workflow-agent-handoff.feature", specRel: "specs/product/sb-031-nominal-workflow-agent-handoff.md", citationId: "SB-031-NOMINAL-WORKFLOW-AGENT-HANDOFF", register: register_50 },
  { id: "SB-033-FAIL-1-ARCHITECTURE-TEMPLATES", featureRel: "tests/features/sb-033-fail-1-architecture-templates.feature", specRel: "specs/product/sb-033-fail-1-architecture-templates.md", citationId: "SB-033-FAIL-1-ARCHITECTURE-TEMPLATES", register: register_51 },
  { id: "SB-033-NOMINAL-ARCHITECTURE-TEMPLATES", featureRel: "tests/features/sb-033-nominal-architecture-templates.feature", specRel: "specs/product/sb-033-nominal-architecture-templates.md", citationId: "SB-033-NOMINAL-ARCHITECTURE-TEMPLATES", register: register_52 },
  { id: "SB-036-FAIL-1-QUALITY-BASELINE-RATCHET", featureRel: "tests/features/sb-036-fail-1-quality-baseline-ratchet.feature", specRel: "specs/product/sb-036-fail-1-quality-baseline-ratchet.md", citationId: "SB-036-FAIL-1-QUALITY-BASELINE-RATCHET", register: register_53 },
  { id: "SB-036-NOMINAL-QUALITY-BASELINE-RATCHET", featureRel: "tests/features/sb-036-nominal-quality-baseline-ratchet.feature", specRel: "specs/product/sb-036-nominal-quality-baseline-ratchet.md", citationId: "SB-036-NOMINAL-QUALITY-BASELINE-RATCHET", register: register_54 },
  { id: "SB-037-FAIL-1-SDD-INTEGRATE-CONCURRENCY", featureRel: "tests/features/sb-037-fail-1-sdd-integrate-concurrency.feature", specRel: "specs/product/sb-037-fail-1-sdd-integrate-concurrency.md", citationId: "SB-037-FAIL-1-SDD-INTEGRATE-CONCURRENCY", register: register_55 },
  { id: "SB-037-NOMINAL-SDD-INTEGRATE-CONCURRENCY", featureRel: "tests/features/sb-037-nominal-sdd-integrate-concurrency.feature", specRel: "specs/product/sb-037-nominal-sdd-integrate-concurrency.md", citationId: "SB-037-NOMINAL-SDD-INTEGRATE-CONCURRENCY", register: register_56 },
  { id: "SB-038-FAIL-1-SECURITY-SUPPRESSION-AUDIT", featureRel: "tests/features/security/sb-038-fail-1-security-suppression-audit.feature", specRel: "specs/product/sb-038-fail-1-security-suppression-audit.md", citationId: "SB-038-FAIL-1-SECURITY-SUPPRESSION-AUDIT", register: register_57 },
  { id: "SB-038-NOMINAL-SECURITY-SUPPRESSION-AUDIT", featureRel: "tests/features/security/sb-038-nominal-security-suppression-audit.feature", specRel: "specs/product/sb-038-nominal-security-suppression-audit.md", citationId: "SB-038-NOMINAL-SECURITY-SUPPRESSION-AUDIT", register: register_58 },
  { id: "SB-039-FAIL-1-SCA-VULNERABILITY-DETECTION", featureRel: "tests/features/sb-039-fail-1-sca-vulnerability-detection.feature", specRel: "specs/product/sb-039-fail-1-sca-vulnerability-detection.md", citationId: "SB-039-FAIL-1-SCA-VULNERABILITY-DETECTION", register: register_59 },
  { id: "SB-039-NOMINAL-SCA-VULNERABILITY-DETECTION", featureRel: "tests/features/sb-039-nominal-sca-vulnerability-detection.feature", specRel: "specs/product/sb-039-nominal-sca-vulnerability-detection.md", citationId: "SB-039-NOMINAL-SCA-VULNERABILITY-DETECTION", register: register_60 },
  { id: "SB-040-FAIL-1-RELEASE-SUPPLY-CHAIN-PROVENANCE", featureRel: "tests/features/sb-040-fail-1-release-supply-chain-provenance.feature", specRel: "specs/product/sb-040-fail-1-release-supply-chain-provenance.md", citationId: "SB-040-FAIL-1-RELEASE-SUPPLY-CHAIN-PROVENANCE", register: register_61 },
  { id: "SB-040-NOMINAL-RELEASE-SUPPLY-CHAIN-PROVENANCE", featureRel: "tests/features/sb-040-nominal-release-supply-chain-provenance.feature", specRel: "specs/product/sb-040-nominal-release-supply-chain-provenance.md", citationId: "SB-040-NOMINAL-RELEASE-SUPPLY-CHAIN-PROVENANCE", register: register_62 },
  { id: "SB-041-FAIL-1-BOUNDED-CONTEXT-TEMPLATE", featureRel: "tests/features/sb-041-fail-1-bounded-context-template.feature", specRel: "specs/product/sb-041-fail-1-bounded-context-template.md", citationId: "SB-041-FAIL-1-BOUNDED-CONTEXT-TEMPLATE", register: register_63 },
  { id: "SB-041-NOMINAL-BOUNDED-CONTEXT-TEMPLATE", featureRel: "tests/features/sb-041-nominal-bounded-context-template.feature", specRel: "specs/product/sb-041-nominal-bounded-context-template.md", citationId: "SB-041-NOMINAL-BOUNDED-CONTEXT-TEMPLATE", register: register_64 },
  { id: "SB-042-FAIL-1-BOUNDED-CONTEXTS-AND-DOCS", featureRel: "tests/features/sb-042-fail-1-bounded-contexts-and-docs.feature", specRel: "specs/product/sb-042-fail-1-bounded-contexts-and-docs.md", citationId: "SB-042-FAIL-1-BOUNDED-CONTEXTS-AND-DOCS", register: register_65 },
  { id: "SB-042-NOMINAL-BOUNDED-CONTEXTS-AND-DOCS", featureRel: "tests/features/sb-042-nominal-bounded-contexts-and-docs.feature", specRel: "specs/product/sb-042-nominal-bounded-contexts-and-docs.md", citationId: "SB-042-NOMINAL-BOUNDED-CONTEXTS-AND-DOCS", register: register_66 },
  { id: "SB-043-FAIL-1-SARIF-SECURITY-REPORTING", featureRel: "tests/features/security/sb-043-fail-1-sarif-security-reporting.feature", specRel: "specs/product/sb-043-fail-1-sarif-security-reporting.md", citationId: "SB-043-FAIL-1-SARIF-SECURITY-REPORTING", register: register_67 },
  { id: "SB-043-NOMINAL-SARIF-SECURITY-REPORTING", featureRel: "tests/features/security/sb-043-nominal-sarif-security-reporting.feature", specRel: "specs/product/sb-043-nominal-sarif-security-reporting.md", citationId: "SB-043-NOMINAL-SARIF-SECURITY-REPORTING", register: register_68 },
  { id: "SB-044-FAIL-1-REPRODUCIBILITY-CANONICAL-ORDERING", featureRel: "tests/features/sb-044-fail-1-reproducibility-canonical-ordering.feature", specRel: "specs/product/sb-044-fail-1-reproducibility-canonical-ordering.md", citationId: "SB-044-FAIL-1-REPRODUCIBILITY-CANONICAL-ORDERING", register: register_69 },
  { id: "SB-044-NOMINAL-REPRODUCIBILITY-CANONICAL-ORDERING", featureRel: "tests/features/sb-044-nominal-reproducibility-canonical-ordering.feature", specRel: "specs/product/sb-044-nominal-reproducibility-canonical-ordering.md", citationId: "SB-044-NOMINAL-REPRODUCIBILITY-CANONICAL-ORDERING", register: register_70 },
  { id: "SB-045-FAIL-1-PDAC-SCHEMA-FAIL-CLOSED", featureRel: "tests/features/sb-045-fail-1-pdac-schema-fail-closed.feature", specRel: "specs/product/sb-045-fail-1-pdac-schema-fail-closed.md", citationId: "SB-045-FAIL-1-PDAC-SCHEMA-FAIL-CLOSED", register: register_71 },
  { id: "SB-045-NOMINAL-PDAC-SCHEMA-FAIL-CLOSED", featureRel: "tests/features/sb-045-nominal-pdac-schema-fail-closed.feature", specRel: "specs/product/sb-045-nominal-pdac-schema-fail-closed.md", citationId: "SB-045-NOMINAL-PDAC-SCHEMA-FAIL-CLOSED", register: register_72 },
  { id: "SB-046-FAIL-1-NATIVE-SDK-CLI-AST", featureRel: "tests/features/sb-046-fail-1-native-sdk-cli-ast.feature", specRel: "specs/product/sb-046-fail-1-native-sdk-cli-ast.md", citationId: "SB-046-FAIL-1-NATIVE-SDK-CLI-AST", register: register_73 },
  { id: "SB-046-NOMINAL-NATIVE-SDK-CLI-AST", featureRel: "tests/features/sb-046-nominal-native-sdk-cli-ast.feature", specRel: "specs/product/sb-046-nominal-native-sdk-cli-ast.md", citationId: "SB-046-NOMINAL-NATIVE-SDK-CLI-AST", register: register_74 },
  { id: "SB-047-FAIL-1-MCP-SERVER-HARDENING-DLP", featureRel: "tests/features/sb-047-fail-1-mcp-server-hardening-dlp.feature", specRel: "specs/product/sb-047-fail-1-mcp-server-hardening-dlp.md", citationId: "SB-047-FAIL-1-MCP-SERVER-HARDENING-DLP", register: register_75 },
  { id: "SB-047-NOMINAL-MCP-SERVER-HARDENING-DLP", featureRel: "tests/features/sb-047-nominal-mcp-server-hardening-dlp.feature", specRel: "specs/product/sb-047-nominal-mcp-server-hardening-dlp.md", citationId: "SB-047-NOMINAL-MCP-SERVER-HARDENING-DLP", register: register_76 },
  { id: "SB-050-FAIL-1-IDE-AGENT-TOOLS-MCP", featureRel: "tests/features/sb-050-fail-1-ide-agent-tools-mcp.feature", specRel: "specs/product/sb-050-fail-1-ide-agent-tools-mcp.md", citationId: "SB-050-FAIL-1-IDE-AGENT-TOOLS-MCP", register: register_77 },
  { id: "SB-050-NOMINAL-IDE-AGENT-TOOLS-MCP", featureRel: "tests/features/sb-050-nominal-ide-agent-tools-mcp.feature", specRel: "specs/product/sb-050-nominal-ide-agent-tools-mcp.md", citationId: "SB-050-NOMINAL-IDE-AGENT-TOOLS-MCP", register: register_78 },
  { id: "SB-051-FAIL-1-REGULATORY-COMPLIANCE-BUNDLE", featureRel: "tests/features/sb-051-fail-1-regulatory-compliance-bundle.feature", specRel: "specs/product/sb-051-fail-1-regulatory-compliance-bundle.md", citationId: "SB-051-FAIL-1-REGULATORY-COMPLIANCE-BUNDLE", register: register_79 },
  { id: "SB-051-NOMINAL-REGULATORY-COMPLIANCE-BUNDLE", featureRel: "tests/features/sb-051-nominal-regulatory-compliance-bundle.feature", specRel: "specs/product/sb-051-nominal-regulatory-compliance-bundle.md", citationId: "SB-051-NOMINAL-REGULATORY-COMPLIANCE-BUNDLE", register: register_80 },
  { id: "SB-051B-FAIL-1-GHERKIN-POLYGLOT-SCAFFOLD", featureRel: "tests/features/sb-051b-fail-1-gherkin-polyglot-scaffold.feature", specRel: "specs/product/sb-051b-fail-1-gherkin-polyglot-scaffold.md", citationId: "SB-051B-FAIL-1-GHERKIN-POLYGLOT-SCAFFOLD", register: register_81 },
  { id: "SB-051B-NOMINAL-GHERKIN-POLYGLOT-SCAFFOLD", featureRel: "tests/features/sb-051b-nominal-gherkin-polyglot-scaffold.feature", specRel: "specs/product/sb-051b-nominal-gherkin-polyglot-scaffold.md", citationId: "SB-051B-NOMINAL-GHERKIN-POLYGLOT-SCAFFOLD", register: register_82 },
  { id: "SB-052-FAIL-1-CLI-DOCTOR", featureRel: "tests/features/sb-052-fail-1-cli-doctor.feature", specRel: "specs/product/sb-052-fail-1-cli-doctor.md", citationId: "SB-052-FAIL-1-CLI-DOCTOR", register: register_83 },
  { id: "SB-052-NOMINAL-CLI-DOCTOR", featureRel: "tests/features/sb-052-nominal-cli-doctor.feature", specRel: "specs/product/sb-052-nominal-cli-doctor.md", citationId: "SB-052-NOMINAL-CLI-DOCTOR", register: register_84 },
  { id: "SB-053-FAIL-1-CLI-MIGRATE", featureRel: "tests/features/sb-053-fail-1-cli-migrate.feature", specRel: "specs/product/sb-053-fail-1-cli-migrate.md", citationId: "SB-053-FAIL-1-CLI-MIGRATE", register: register_85 },
  { id: "SB-053-NOMINAL-CLI-MIGRATE", featureRel: "tests/features/sb-053-nominal-cli-migrate.feature", specRel: "specs/product/sb-053-nominal-cli-migrate.md", citationId: "SB-053-NOMINAL-CLI-MIGRATE", register: register_86 },
  { id: "SB-057-FAIL-1-SARIF-SAST-INGESTION", featureRel: "tests/features/sb-057-fail-1-sarif-sast-ingestion.feature", specRel: "specs/product/sb-057-fail-1-sarif-sast-ingestion.md", citationId: "SB-057-FAIL-1-SARIF-SAST-INGESTION", register: register_87 },
  { id: "SB-057-NOMINAL-SARIF-SAST-INGESTION", featureRel: "tests/features/sb-057-nominal-sarif-sast-ingestion.feature", specRel: "specs/product/sb-057-nominal-sarif-sast-ingestion.md", citationId: "SB-057-NOMINAL-SARIF-SAST-INGESTION", register: register_88 },
  { id: "SB-058-FAIL-1-POLYGLOT-PII-LOGGING", featureRel: "tests/features/sb-058-fail-1-polyglot-pii-logging.feature", specRel: "specs/product/sb-058-fail-1-polyglot-pii-logging.md", citationId: "SB-058-FAIL-1-POLYGLOT-PII-LOGGING", register: register_89 },
  { id: "SB-058-NOMINAL-POLYGLOT-PII-LOGGING", featureRel: "tests/features/sb-058-nominal-polyglot-pii-logging.feature", specRel: "specs/product/sb-058-nominal-polyglot-pii-logging.md", citationId: "SB-058-NOMINAL-POLYGLOT-PII-LOGGING", register: register_90 },
  { id: "SB-059-FAIL-1-POLYGLOT-CLI-ORCHESTRATION", featureRel: "tests/features/sb-059-fail-1-polyglot-cli-orchestration.feature", specRel: "specs/product/sb-059-fail-1-polyglot-cli-orchestration.md", citationId: "SB-059-FAIL-1-POLYGLOT-CLI-ORCHESTRATION", register: register_91 },
  { id: "SB-059-NOMINAL-POLYGLOT-CLI-ORCHESTRATION", featureRel: "tests/features/sb-059-nominal-polyglot-cli-orchestration.feature", specRel: "specs/product/sb-059-nominal-polyglot-cli-orchestration.md", citationId: "SB-059-NOMINAL-POLYGLOT-CLI-ORCHESTRATION", register: register_92 },
  { id: "SB-060-FAIL-1-DOCTOR-SECURITY-TOOLS", featureRel: "tests/features/security/sb-060-fail-1-doctor-security-tools.feature", specRel: "specs/product/sb-060-fail-1-doctor-security-tools.md", citationId: "SB-060-FAIL-1-DOCTOR-SECURITY-TOOLS", register: register_93 },
  { id: "SB-060-NOMINAL-DOCTOR-SECURITY-TOOLS", featureRel: "tests/features/security/sb-060-nominal-doctor-security-tools.feature", specRel: "specs/product/sb-060-nominal-doctor-security-tools.md", citationId: "SB-060-NOMINAL-DOCTOR-SECURITY-TOOLS", register: register_94 },
  { id: "SB-061-FAIL-1-INCREMENT-PROFILE-AND-SEMVER-GUARD", featureRel: "tests/features/sb-061-fail-1-increment-profile-and-semver-guard.feature", specRel: "specs/product/sb-061-fail-1-increment-profile-and-semver-guard.md", citationId: "SB-061-FAIL-1-INCREMENT-PROFILE-AND-SEMVER-GUARD", register: register_95 },
  { id: "SB-061-NOMINAL-INCREMENT-PROFILE-AND-SEMVER-GUARD", featureRel: "tests/features/sb-061-nominal-increment-profile-and-semver-guard.feature", specRel: "specs/product/sb-061-nominal-increment-profile-and-semver-guard.md", citationId: "SB-061-NOMINAL-INCREMENT-PROFILE-AND-SEMVER-GUARD", register: register_96 },
  { id: "SB-070-FAIL-1-BDD-STEP-LANGUAGE-SYNC", featureRel: "tests/features/sb-070-fail-1-bdd-step-language-sync.feature", specRel: "specs/product/sb-070-fail-1-bdd-step-language-sync.md", citationId: "SB-070-FAIL-1-BDD-STEP-LANGUAGE-SYNC", register: register_97 },
  { id: "SB-070-NOMINAL-BDD-STEP-LANGUAGE-SYNC", featureRel: "tests/features/sb-070-nominal-bdd-step-language-sync.feature", specRel: "specs/product/sb-070-nominal-bdd-step-language-sync.md", citationId: "SB-070-NOMINAL-BDD-STEP-LANGUAGE-SYNC", register: register_98 },
  { id: "SB-073-FAIL-1-EXECUTABLE-STRICT-CODING-RULES", featureRel: "tests/features/sb-073-fail-1-executable-strict-coding-rules.feature", specRel: "specs/product/sb-073-fail-1-executable-strict-coding-rules.md", citationId: "SB-073-FAIL-1-EXECUTABLE-STRICT-CODING-RULES", register: register_99 },
  { id: "SB-073-NOMINAL-EXECUTABLE-STRICT-CODING-RULES", featureRel: "tests/features/sb-073-nominal-executable-strict-coding-rules.feature", specRel: "specs/product/sb-073-nominal-executable-strict-coding-rules.md", citationId: "SB-073-NOMINAL-EXECUTABLE-STRICT-CODING-RULES", register: register_100 },
  { id: "SB-074-FAIL-1-POLYGLOT-LINTER-VERIFY-ALL", featureRel: "tests/features/sb-074-fail-1-polyglot-linter-verify-all.feature", specRel: "specs/product/sb-074-fail-1-polyglot-linter-verify-all.md", citationId: "SB-074-FAIL-1-POLYGLOT-LINTER-VERIFY-ALL", register: register_101 },
  { id: "SB-074-NOMINAL-POLYGLOT-LINTER-VERIFY-ALL", featureRel: "tests/features/sb-074-nominal-polyglot-linter-verify-all.feature", specRel: "specs/product/sb-074-nominal-polyglot-linter-verify-all.md", citationId: "SB-074-NOMINAL-POLYGLOT-LINTER-VERIFY-ALL", register: register_102 },
  { id: "SB-076-FAIL-1-GHERKIN-RESOLVER-MCP-PARITY", featureRel: "tests/features/sb-076-fail-1-gherkin-resolver-mcp-parity.feature", specRel: "specs/product/sb-076-fail-1-gherkin-resolver-mcp-parity.md", citationId: "SB-076-FAIL-1-GHERKIN-RESOLVER-MCP-PARITY", register: register_103 },
  { id: "SB-076-NOMINAL-GHERKIN-RESOLVER-MCP-PARITY", featureRel: "tests/features/sb-076-nominal-gherkin-resolver-mcp-parity.feature", specRel: "specs/product/sb-076-nominal-gherkin-resolver-mcp-parity.md", citationId: "SB-076-NOMINAL-GHERKIN-RESOLVER-MCP-PARITY", register: register_104 },
  { id: "SB-077-FAIL-1-POLYGLOT-VERIFY-PARITY", featureRel: "tests/features/sb-077-fail-1-polyglot-verify-parity.feature", specRel: "specs/product/sb-077-fail-1-polyglot-verify-parity.md", citationId: "SB-077-FAIL-1-POLYGLOT-VERIFY-PARITY", register: register_105 },
  { id: "SB-077-NOMINAL-POLYGLOT-VERIFY-PARITY", featureRel: "tests/features/sb-077-nominal-polyglot-verify-parity.feature", specRel: "specs/product/sb-077-nominal-polyglot-verify-parity.md", citationId: "SB-077-NOMINAL-POLYGLOT-VERIFY-PARITY", register: register_106 },
  { id: "SB-078-FAIL-1-INSPECTOR-CODE-GRAPH", featureRel: "tests/features/sb-078-fail-1-inspector-code-graph.feature", specRel: "specs/product/sb-078-fail-1-inspector-code-graph.md", citationId: "SB-078-FAIL-1-INSPECTOR-CODE-GRAPH", register: register_107 },
  { id: "SB-078-NOMINAL-INSPECTOR-CODE-GRAPH", featureRel: "tests/features/sb-078-nominal-inspector-code-graph.feature", specRel: "specs/product/sb-078-nominal-inspector-code-graph.md", citationId: "SB-078-NOMINAL-INSPECTOR-CODE-GRAPH", register: register_108 },
  { id: "SB-079-FAIL-1-SCA-RECURSIVE-DOCTOR-TOOLCHAINS", featureRel: "tests/features/sb-079-fail-1-sca-recursive-doctor-toolchains.feature", specRel: "specs/product/sb-079-fail-1-sca-recursive-doctor-toolchains.md", citationId: "SB-079-FAIL-1-SCA-RECURSIVE-DOCTOR-TOOLCHAINS", register: register_109 },
  { id: "SB-079-NOMINAL-SCA-RECURSIVE-DOCTOR-TOOLCHAINS", featureRel: "tests/features/sb-079-nominal-sca-recursive-doctor-toolchains.feature", specRel: "specs/product/sb-079-nominal-sca-recursive-doctor-toolchains.md", citationId: "SB-079-NOMINAL-SCA-RECURSIVE-DOCTOR-TOOLCHAINS", register: register_110 },
  { id: "SB-080-FAIL-1-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS", featureRel: "tests/features/sb-080-fail-1-align-skills-agent-templates-prose-digests.feature", specRel: "specs/product/sb-080-fail-1-align-skills-agent-templates-prose-digests.md", citationId: "SB-080-FAIL-1-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS", register: register_111 },
  { id: "SB-080-NOMINAL-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS", featureRel: "tests/features/sb-080-nominal-align-skills-agent-templates-prose-digests.feature", specRel: "specs/product/sb-080-nominal-align-skills-agent-templates-prose-digests.md", citationId: "SB-080-NOMINAL-ALIGN-SKILLS-AGENT-TEMPLATES-PROSE-DIGESTS", register: register_112 },
  { id: "SB-081-FAIL-1-UNIFY-YAML-FRONTMATTER-CITATIONS", featureRel: "tests/features/sb-081-fail-1-unify-yaml-frontmatter-citations.feature", specRel: "specs/product/sb-081-fail-1-unify-yaml-frontmatter-citations.md", citationId: "SB-081-FAIL-1-UNIFY-YAML-FRONTMATTER-CITATIONS", register: register_113 },
  { id: "SB-081-NOMINAL-UNIFY-YAML-FRONTMATTER-CITATIONS", featureRel: "tests/features/sb-081-nominal-unify-yaml-frontmatter-citations.feature", specRel: "specs/product/sb-081-nominal-unify-yaml-frontmatter-citations.md", citationId: "SB-081-NOMINAL-UNIFY-YAML-FRONTMATTER-CITATIONS", register: register_114 },
  { id: "SB-OBS-FAIL-1-RUNTIME-OBSERVABILITY", featureRel: "tests/features/sb-obs-fail-1-runtime-observability.feature", specRel: "specs/product/sb-obs-fail-1-runtime-observability.md", citationId: "SB-OBS-FAIL-1-RUNTIME-OBSERVABILITY", register: register_115 },
  { id: "SB-OBS-NOMINAL-RUNTIME-OBSERVABILITY", featureRel: "tests/features/sb-obs-nominal-runtime-observability.feature", specRel: "specs/product/sb-obs-nominal-runtime-observability.md", citationId: "SB-OBS-NOMINAL-RUNTIME-OBSERVABILITY", register: register_116 },
];

describe("Issue #257 Consolidated 36 UCs Root Executable BDD Suite", () => {
  const collectedResults: Array<{ "test-id": string; level: "integration"; outcome: "passed"; citations: Array<{ id: string; digest: string }> }> = [];

  afterAll(() => {
    if (collectedResults.length > 0) {
      appendVerificationEvidenceResults({
        rootDir: ROOT_DIR,
        outputPath: path.join(ROOT_DIR, "reports/verification-evidence.json"),
        provider: "vitest-bdd",
        runId: "issue-257-root-bdd",
        results: collectedResults,
      });
    }
  });

  for (const spec of ISSUE_257_BDD_SPECS) {
    it(`executes ${spec.id}`, async () => {
      const registry = new BddStepRegistry();
      spec.register(registry);
      const report = await executeBddFeature(path.join(ROOT_DIR, spec.featureRel), registry, { rootDir: ROOT_DIR });
      const failed = report.scenarios
        .filter((s) => s.status !== "passed")
        .map((s) => ({ name: s.name, steps: s.steps.filter((st) => st.status !== "passed") }));
      expect(report.passed, JSON.stringify(failed)).toBe(true);
      expect(report.scenarios.length).toBeGreaterThan(0);
      collectedResults.push({
        "test-id": `BDD-${spec.id}`,
        level: "integration",
        outcome: "passed",
        citations: [
          {
            id: spec.citationId,
            digest: contentDigestFile(path.join(ROOT_DIR, spec.specRel)),
          },
        ],
      });
    });
  }
});
