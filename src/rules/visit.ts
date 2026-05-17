import type { SyntaxNode } from "../parse/treesitter.js";
import { nodeTouchesChangedLines } from "../parse/diff-map.js";

export function visitTree(
  root: SyntaxNode,
  visitor: (node: SyntaxNode) => void,
): void {
  const walk = (node: SyntaxNode): void => {
    visitor(node);
    for (const child of node.namedChildren) walk(child);
  };
  walk(root);
}

export function touchesChanged(
  node: SyntaxNode,
  changedLines: Set<number>,
): boolean {
  const startLine = node.startPosition.row + 1;
  const endLine = node.endPosition.row + 1;
  return nodeTouchesChangedLines(startLine, endLine, changedLines);
}

export function isAsyncFunctionNode(node: SyntaxNode): boolean {
  const asyncTypes = new Set([
    "function_declaration",
    "generator_function_declaration",
    "method_definition",
    "arrow_function",
    "function_expression",
  ]);
  if (!asyncTypes.has(node.type)) return false;
  return node.children.some((c) => c.type === "async");
}
