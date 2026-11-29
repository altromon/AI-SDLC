// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/spec-chg-066-multilang-code-graph-resolution.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "a polyglot repository with multi-file modules in TypeScript (.mts/.cts and tsconfig.json paths), Python, Go (with go.mod), Rust, C/C++, Java, and C#"],
  ['given', "a TypeScript file using \"export ... from\" and a C++ file using relative '#include \"local.h\"'"],
  ['when', "\"DefaultCodeGraphService.query\" is invoked with depth 1 for each language entry file"],
  ['then', "each query returns real inter-file \"edges\" and language-accurate \"symbols\""],
  ['given', "the C++ include edge has kind \"include\""],
  ['given', "the TypeScript re-export edge has kind \"re-export\""],
  ['given', "standard module imports have kind \"import\""],
  ['given', "a Python file with \"from . import foo\" where ast.ImportFrom.module is None and level is 1"],
  ['given', "a Go file with grouped \"import (...)\" and PascalCase/camelCase \"type ... struct\" and \"type ... interface\""],
  ['given', "a Rust file with \"pub mod sub;\", \"pub(crate) fn helper()\", and \"use crate::a::{b, c};\""],
  ['given', "a C# or Java file with \"public sealed class\" and same-line namespace-wrapped class declarations"],
  ['when', "the language adapters extract symbols and imports"],
  ['then', "Python relative dot imports preserve leading dots and resolve to package files"],
  ['given', "Go structs, interfaces, and PascalCase exported visibility are classified accurately"],
  ['given', "Rust intra-crate \"mod\", \"pub(crate)\", and braced \"use\" targets are resolved"],
  ['given', "\"PolyglotFallbackAdapter\" extracts multi-modifier and same-line namespace classes with accurate \"exported\" flags"],
  ['given', "source files importing external packages or missing local targets alongside malformed \"go.mod\" or \"tsconfig.json\""],
  ['when', "\"resolveImportToNodePath\" and \"DefaultCodeGraphService.query\" execute"],
  ['then', "unresolvable references return null without throwing unhandled exceptions"],
  ['given', "no fabricated inter-file edges are emitted"],
  ['given', "a repository file containing a traversal specifier such as \"../../etc/passwd\" or a \"tsconfig.json\" path alias escaping \"repoRoot\""],
  ['when', "\"resolveImportToNodePath\" resolves the import candidate"],
  ['then', "any candidate path escaping \"repoRoot\" is rejected by FS-Jail confinement"],
  ['given', "no node outside \"repoRoot\" is accessed or linked in the Code Graph"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
