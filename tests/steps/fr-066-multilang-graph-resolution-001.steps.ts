// AUTO-GENERATED RED BDD STEP DEFINITIONS (tests/features/fr-066-multilang-graph-resolution-001.feature)
import { BddStepRegistry } from '@aisdlc/core';

const STEP_SPECS: ReadonlyArray<readonly ['given' | 'when' | 'then', string]> = [
  ['given', "a polyglot repository containing Python, Go (with go.mod), Rust, C/C++, Java, C#, and TypeScript (.mts/.cts and tsconfig.json paths) source files"],
  ['given', "a TypeScript file containing an \"export ... from\" re-export and a C++ file containing a relative '#include \"local.h\"'"],
  ['when', "the Code Graph engine indexes the repository and runs \"resolveImportToNodePath\""],
  ['then', "Python, Go, Rust, C/C++, Java, C#, and TypeScript/JavaScript imports resolve to their matching repository node paths"],
  ['given', "the C++ include edge is recorded with kind \"include\""],
  ['given', "the TypeScript re-export edge is recorded with kind \"re-export\""],
  ['given', "standard module imports are recorded with kind \"import\""],
  ['given', "a Python file with \"from . import foo\" where ast.ImportFrom.module is None and level is 1"],
  ['given', "a Go file parsed in fallback mode with grouped \"import (...)\" and PascalCase/camelCase \"type ... struct\" and \"type ... interface\" declarations"],
  ['given', "a Rust file with \"pub mod sub;\", \"pub(crate) fn helper()\", and \"use crate::a::{b, c};\""],
  ['given', "a C# or Java file with \"public sealed class\" and same-line namespace-wrapped class declarations"],
  ['when', "the native and polyglot fallback adapters extract symbols and imports"],
  ['then', "\"PythonGraphAdapter\" preserves the leading dot level and resolves \"foo\" relative to the importing package"],
  ['given', "Go structs and interfaces are classified accurately with PascalCase export visibility"],
  ['given', "Rust intra-crate \"mod\", \"pub(crate)\", and braced \"use crate::a::{b, c}\" references are extracted"],
  ['given', "\"PolyglotFallbackAdapter\" extracts multi-modifier and same-line namespace-wrapped classes with accurate exported visibility"],
  ['given', "source files referencing non-existent local modules, external third-party packages, or missing/malformed \"go.mod\" and \"tsconfig.json\" files"],
  ['when', "the Code Graph engine indexes the files and invokes \"resolveImportToNodePath\""],
  ['then', "unresolvable references return null without throwing unhandled exceptions"],
  ['given', "no false inter-file edges are created in the Code Graph"],
];

export function registerSteps(registry: BddStepRegistry): void {
  for (const [method, text] of STEP_SPECS) {
    registry[method](text, () => {
      throw new Error(`RED: Step not implemented: ${text}`);
    });
  }
}
