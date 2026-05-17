import type { SyntaxNode } from "../parse/treesitter.js";

/** Statement-like nodes we walk in execution order within a block */
const STATEMENT_TYPES = new Set([
  "expression_statement",
  "return_statement",
  "throw_statement",
  "if_statement",
  "for_statement",
  "for_in_statement",
  "for_of_statement",
  "while_statement",
  "do_statement",
  "switch_statement",
  "try_statement",
  "break_statement",
  "continue_statement",
  "variable_declaration",
  "lexical_declaration",
  "empty_statement",
  "debugger_statement",
]);

export interface StatementSpan {
  node: SyntaxNode;
  startLine: number;
  endLine: number;
}

/** Collect direct statement children of a block-like node in source order */
export function collectStatements(block: SyntaxNode): StatementSpan[] {
  const spans: StatementSpan[] = [];

  for (const child of block.namedChildren) {
    if (STATEMENT_TYPES.has(child.type)) {
      spans.push({
        node: child,
        startLine: child.startPosition.row + 1,
        endLine: child.endPosition.row + 1,
      });
    }
  }

  return spans;
}

export function getFunctionBodies(root: SyntaxNode): SyntaxNode[] {
  const bodies: SyntaxNode[] = [];
  const functionTypes = new Set([
    "function_declaration",
    "method_definition",
    "arrow_function",
    "function_expression",
  ]);

  const visit = (node: SyntaxNode): void => {
    if (functionTypes.has(node.type)) {
      const body = node.childForFieldName("body");
      if (body) bodies.push(body);
    }
    for (const child of node.namedChildren) visit(child);
  };

  visit(root);
  return bodies;
}

export function isTerminatorStatement(node: SyntaxNode): boolean {
  if (node.type === "return_statement" || node.type === "throw_statement") {
    return true;
  }
  if (node.type === "expression_statement") {
    const text = node.text;
    return /\bprocess\.exit\s*\(/.test(text);
  }
  return false;
}
