/**
 * AI-SDLC: TypeScript/JavaScript Real AST Static Analysis Engine
 * Powered by ts-morph (MIT License)
 */

import * as path from 'path';
import { Node, Project, SourceFile, SyntaxKind } from 'ts-morph';
import { FunctionMetrics, FunctionVisibility } from '../../types/index.js';

const CYCLOMATIC_KINDS = new Set<SyntaxKind>([
  SyntaxKind.IfStatement,
  SyntaxKind.ConditionalExpression,
  SyntaxKind.ForStatement,
  SyntaxKind.ForInStatement,
  SyntaxKind.ForOfStatement,
  SyntaxKind.WhileStatement,
  SyntaxKind.DoStatement,
  SyntaxKind.CaseClause,
  SyntaxKind.CatchClause,
]);

const LOGICAL_BINARY_OPS = new Set<SyntaxKind>([
  SyntaxKind.AmpersandAmpersandToken,
  SyntaxKind.BarBarToken,
  SyntaxKind.QuestionQuestionToken,
]);

let sharedProject: Project | null = null;

export function getSharedProject(): Project {
  if (!sharedProject) {
    sharedProject = new Project({
      useInMemoryFileSystem: true,
      compilerOptions: { allowJs: true, jsx: 1 },
    });
  }
  return sharedProject;
}

export function resolveDeclarationName(node: Node): string | null {
  if (
    Node.isFunctionDeclaration(node) ||
    Node.isMethodDeclaration(node) ||
    Node.isGetAccessorDeclaration(node) ||
    Node.isSetAccessorDeclaration(node)
  ) {
    const prefix = Node.isGetAccessorDeclaration(node) ? 'get ' : Node.isSetAccessorDeclaration(node) ? 'set ' : '';
    return `${prefix}${node.getName() || 'anonymous'}`;
  }
  if (Node.isConstructorDeclaration(node)) return 'constructor';
  return null;
}

export function resolveExpressionParentName(parent: Node): string {
  if (Node.isVariableDeclaration(parent) || Node.isPropertyAssignment(parent) || Node.isPropertyDeclaration(parent)) {
    return parent.getName();
  }
  if (Node.isCallExpression(parent)) {
    const args = parent.getArguments();
    if (args.length > 0 && Node.isStringLiteral(args[0])) {
      return args[0].getLiteralText();
    }
    return parent.getExpression().getText();
  }
  return 'anonymous';
}

export function resolveFunctionName(node: Node): string {
  const declName = resolveDeclarationName(node);
  if (declName) return declName;

  const parent = node.getParent();
  return parent ? resolveExpressionParentName(parent) : 'anonymous';
}

export function isBranchNode(kind: SyntaxKind, child: Node): boolean {
  if (CYCLOMATIC_KINDS.has(kind)) return true;
  if (kind === SyntaxKind.BinaryExpression) {
    const binExpr = child.asKind(SyntaxKind.BinaryExpression);
    return LOGICAL_BINARY_OPS.has(binExpr?.getOperatorToken().getKind() ?? SyntaxKind.Unknown);
  }
  return false;
}

export function computeCyclomaticFromAst(node: Node): number {
  let complexity = 1;
  node.forEachDescendant((child, traversal) => {
    if (isNestedFunctionBoundary(child, node)) {
      traversal.skip();
      return;
    }
    if (isBranchNode(child.getKind(), child)) {
      complexity++;
    }
  });
  return complexity;
}

export function isNestedFunctionBoundary(child: Node, root: Node): boolean {
  if (child === root) return false;
  return (
    Node.isFunctionDeclaration(child) ||
    Node.isMethodDeclaration(child) ||
    Node.isConstructorDeclaration(child)
  );
}

export function computeCognitiveFromAst(node: Node, currentNesting = 0): number {
  let cognitive = 0;
  for (const child of node.getChildren()) {
    const kind = child.getKind();
    const isControlFlow = CYCLOMATIC_KINDS.has(kind);
    const nextNesting = isControlFlow ? currentNesting + 1 : currentNesting;

    if (isControlFlow) {
      cognitive += kind === SyntaxKind.CaseClause ? 1 : 1 + currentNesting;
    }

    if (!isNestedFunctionBoundary(child, node)) {
      cognitive += computeCognitiveFromAst(child, nextNesting);
    }
  }
  return cognitive;
}

export function calculateLocAndHalstead(fullText: string, cyclomatic: number): { loc: number; mi: number } {
  const allLines = fullText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const commentLines = allLines.filter((l) => l.startsWith('//') || l.startsWith('/*') || l.startsWith('*')).length;
  const loc = Math.max(1, allLines.length - commentLines);

  const cleanText = fullText.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
  const tokens = cleanText.split(/[\s,;().{}[\]=+\-*/<>!&|:]+/).filter((t) => t.length > 0);
  const N = tokens.length || 1;
  const n = new Set(tokens).size || 1;
  const V = Math.max(1, N * Math.log2(Math.max(2, n)));

  const perCM = allLines.length > 0 ? commentLines / allLines.length : 0;
  const commentWeight = 50 * Math.sin(Math.sqrt(2.4 * perCM));

  const rawMI = 171 - 5.2 * Math.log(V) - 0.23 * cyclomatic - 16.2 * Math.log(loc) + commentWeight;
  const normalizedMI = Math.max(0, Math.min(100, (rawMI * 100) / 171));

  return { loc, mi: Math.round(normalizedMI * 10) / 10 };
}

const TEST_FILE_PATTERN = /(?:^|\/)(?:tests|__tests__|fixtures)\/|\.(?:spec|test)\.[cm]?[jt]sx?$/i;
const EMPTY_UI_HANDLER_PATTERN = /\bon[A-Z]\w*\s*=\s*\{\s*(?:\([^)]*\)\s*=>\s*\{\s*\}|function\s*\([^)]*\)\s*\{\s*\})\s*\}/;
const FAKE_WIRING_STUB_PATTERN = /(?:\/\/\s*T[O]DO:\s*(?:connect|wire|integrate)\b|\b(?:m[o]ckData|F[A]KE_DATA)\b)/i;

export function isProductionFile(filePath: string): boolean {
  return !TEST_FILE_PATTERN.test(filePath.replace(/\\/g, '/'));
}

export function detectAstCodeSmells(node: Node, fullText: string, filePath: string): string[] {
  const smells: string[] = [];
  if (node.getDescendantsOfKind(SyntaxKind.AnyKeyword).length > 0) {
    smells.push('Uso prohibido de "any"');
  }
  if (/\/\/\s*@ts-ignore|\/\/\s*eslint-disable/.test(fullText)) {
    smells.push('Supresión no autorizada de linter');
  }
  if (isProductionFile(filePath)) {
    if (EMPTY_UI_HANDLER_PATTERN.test(fullText)) {
      smells.push('Handler de UI vacío (fake-wiring detectado)');
    }
    if (FAKE_WIRING_STUB_PATTERN.test(fullText)) {
      smells.push('Datos simulados o conexión pendiente en producción (fake-wiring)');
    }
  }
  return smells;
}

export function isDeclarationFunction(node: Node): boolean {
  return (
    Node.isFunctionDeclaration(node) ||
    Node.isMethodDeclaration(node) ||
    Node.isConstructorDeclaration(node) ||
    Node.isGetAccessorDeclaration(node) ||
    Node.isSetAccessorDeclaration(node)
  );
}

export function isAnalyzableArrowOrExpr(node: Node): boolean {
  if (!Node.isArrowFunction(node) && !Node.isFunctionExpression(node)) return false;
  const parent = node.getParent();
  if (!parent) return false;
  if (Node.isVariableDeclaration(parent) || Node.isPropertyAssignment(parent) || Node.isPropertyDeclaration(parent)) {
    return true;
  }
  if (Node.isCallExpression(parent)) {
    return ['it', 'test'].includes(parent.getExpression().getText());
  }
  return false;
}

export function isAnalyzableFunction(node: Node): boolean {
  return isDeclarationFunction(node) || isAnalyzableArrowOrExpr(node);
}

export function getMemberNameText(node: Node): string {
  if (
    Node.isMethodDeclaration(node) ||
    Node.isGetAccessorDeclaration(node) ||
    Node.isSetAccessorDeclaration(node) ||
    Node.isPropertyDeclaration(node)
  ) {
    return node.getName() || '';
  }
  return '';
}

export function isInExportedObjectLiteral(node: Node, exportedNodes: ReadonlySet<Node>): boolean {
  const obj = node.getFirstAncestorByKind(SyntaxKind.ObjectLiteralExpression);
  if (!obj) return false;
  const varDecl = obj.getFirstAncestorByKind(SyntaxKind.VariableDeclaration);
  if (!varDecl) return false;
  if (exportedNodes.has(varDecl)) return true;
  const varStmt = varDecl.getFirstAncestorByKind(SyntaxKind.VariableStatement);
  return Boolean(varStmt?.isExported());
}

export function resolveTsMemberVisibility(node: Node): FunctionVisibility {
  if (Node.isModifierable(node)) {
    if (node.hasModifier(SyntaxKind.PrivateKeyword) || node.hasModifier(SyntaxKind.ProtectedKeyword)) {
      return 'non-public';
    }
  }
  return getMemberNameText(node).startsWith('#') ? 'non-public' : 'public';
}

export function isExportedTsVariable(node: Node, exportedNodes: ReadonlySet<Node>): boolean {
  const parent = node.getParent();
  if (!parent || !Node.isVariableDeclaration(parent)) return false;
  if (exportedNodes.has(parent)) return true;
  const varStmt = parent.getFirstAncestorByKind(SyntaxKind.VariableStatement);
  return Boolean(varStmt?.isExported());
}

export function isTsMemberAccessorOrMethod(node: Node): boolean {
  return (
    Node.isMethodDeclaration(node) ||
    Node.isGetAccessorDeclaration(node) ||
    Node.isSetAccessorDeclaration(node)
  );
}

export function resolveExpressionVisibility(node: Node, exportedNodes: ReadonlySet<Node>): FunctionVisibility {
  const parent = node.getParent();
  if (parent && Node.isPropertyDeclaration(parent)) return resolveTsMemberVisibility(parent);
  if (parent && Node.isPropertyAssignment(parent)) {
    return isInExportedObjectLiteral(parent, exportedNodes) ? 'public' : 'non-public';
  }
  if (parent && Node.isVariableDeclaration(parent)) {
    return isExportedTsVariable(node, exportedNodes) ? 'public' : 'non-public';
  }
  return 'non-public';
}

export function resolveMethodOrAccessorVisibility(node: Node, exportedNodes: ReadonlySet<Node>): FunctionVisibility {
  const parent = node.getParent();
  if (parent && Node.isObjectLiteralExpression(parent)) {
    return isInExportedObjectLiteral(node, exportedNodes) ? 'public' : 'non-public';
  }
  return resolveTsMemberVisibility(node);
}

export function resolveTsFunctionVisibility(node: Node, exportedNodes: ReadonlySet<Node>): FunctionVisibility {
  if (isTsMemberAccessorOrMethod(node)) return resolveMethodOrAccessorVisibility(node, exportedNodes);
  if (Node.isFunctionDeclaration(node)) {
    const isPub = node.isExported() || node.isDefaultExport() || exportedNodes.has(node);
    return isPub ? 'public' : 'non-public';
  }
  if (Node.isArrowFunction(node) || Node.isFunctionExpression(node)) {
    return resolveExpressionVisibility(node, exportedNodes);
  }
  return Node.isConstructorDeclaration(node) ? 'public' : 'non-public';
}

export function buildNodeMetrics(
  node: Node,
  filePath: string,
  exportedNodes: ReadonlySet<Node> = new Set()
): FunctionMetrics {
  const functionName = resolveFunctionName(node);
  const cyclomatic = computeCyclomaticFromAst(node);
  const cognitive = computeCognitiveFromAst(node);
  const fullText = node.getFullText();
  const { loc, mi } = calculateLocAndHalstead(fullText, cyclomatic);
  const codeSmells = detectAstCodeSmells(node, fullText, filePath);

  const line = typeof node.getStartLineNumber === 'function' ? node.getStartLineNumber() : 1;
  const endLine = typeof node.getEndLineNumber === 'function' ? node.getEndLineNumber() : line + Math.max(1, loc) - 1;
  const visibility = resolveTsFunctionVisibility(node, exportedNodes);
  return { functionName, filePath, loc, cyclomatic, cognitive, maintainability: mi, codeSmells, line, endLine, visibility };
}


export function createTempSourceFile(project: Project, content: string, filePath: string): SourceFile {
  const ext = path.extname(filePath).toLowerCase() || '.ts';
  const fileName = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}${ext}`;
  return project.createSourceFile(fileName, content, { overwrite: true });
}

export function createFallbackModuleMetrics(filePath: string, smells: string[]): FunctionMetrics[] {
  return [
    {
      functionName: 'main_module',
      filePath,
      loc: 1,
      cyclomatic: 1,
      cognitive: 0,
      maintainability: 100,
      codeSmells: smells,
    },
  ];
}

export function extractFunctionsTypeScriptAst(content: string, filePath: string): FunctionMetrics[] {
  const project = getSharedProject();
  const sourceFile = createTempSourceFile(project, content, filePath);
  const metricsList: FunctionMetrics[] = [];

  try {
    const exportedNodes = new Set<Node>(Array.from(sourceFile.getExportedDeclarations().values()).flat());
    sourceFile.forEachDescendant((node) => {
      if (isAnalyzableFunction(node)) {
        metricsList.push(buildNodeMetrics(node, filePath, exportedNodes));
      }
    });
    if (metricsList.length > 0) {
      return metricsList;
    }
    const smells = detectAstCodeSmells(sourceFile, content, filePath);
    return smells.length > 0 ? createFallbackModuleMetrics(filePath, smells) : [];
  } finally {
    sourceFile.forget();
  }
}
