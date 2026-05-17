import type { SyntaxNode } from "../parse/treesitter.js";
import type { RuleId } from "../types/finding.js";

/** AST-level signals that the pattern is intentional (no comment needed). */
export function codeSignalSuppresses(
  ruleId: RuleId,
  nodeLine: number,
  root: SyntaxNode,
): string | null {
  if (ruleId === "R8") return r8CodeSignal(nodeLine, root);
  if (ruleId === "R5") return r5CodeSignal(nodeLine, root);
  return null;
}

function nodeAtLine(root: SyntaxNode, line: number): SyntaxNode | null {
  let found: SyntaxNode | null = null;
  const walk = (n: SyntaxNode): void => {
    const start = n.startPosition.row + 1;
    const end = n.endPosition.row + 1;
    if (line >= start && line <= end) {
      if (
        !found ||
        end - start <
          found.endPosition.row -
            found.startPosition.row +
            1
      ) {
        found = n;
      }
    }
    for (const c of n.namedChildren) walk(c);
  };
  walk(root);
  return found;
}

function r8CodeSignal(line: number, root: SyntaxNode): string | null {
  const node = nodeAtLine(root, line);
  if (!node) return null;

  let expr: SyntaxNode | null = node;
  if (node.type === "expression_statement") {
    expr = node.namedChildren[0] ?? null;
  }

  if (expr?.type === "unary_expression" && expr.text.startsWith("void")) {
    return "void expression marks intentional fire-and-forget";
  }

  if (expr?.type === "call_expression") {
    const fn = expr.childForFieldName("function");
    if (fn?.type === "member_expression") {
      const prop = fn.childForFieldName("property")?.text;
      if (prop === "catch" || prop === "then" || prop === "finally") {
        return "promise has .catch/.then handler";
      }
    }
  }

  if (isSequentialForLoop(line, root)) {
    return "sequential for-loop with await elsewhere in body";
  }

  return null;
}

function findForLoopContaining(
  line: number,
  root: SyntaxNode,
): SyntaxNode | null {
  let found: SyntaxNode | null = null;
  const walk = (n: SyntaxNode): void => {
    if (
      (n.type === "for_statement" ||
        n.type === "for_in_statement" ||
        n.type === "for_of_statement") &&
      line >= n.startPosition.row + 1 &&
      line <= n.endPosition.row + 1
    ) {
      found = n;
    }
    for (const c of n.namedChildren) walk(c);
  };
  walk(root);
  return found;
}

function isSequentialForLoop(line: number, root: SyntaxNode): boolean {
  const loop = findForLoopContaining(line, root);
  if (!loop) return false;

  const body = loop.childForFieldName("body");
  if (!body) return false;

  let hasAwait = false;
  let hasFloatingFetch = false;
  const walkBody = (n: SyntaxNode): void => {
    if (n.type === "await_expression") hasAwait = true;
    if (
      n.type === "call_expression" &&
      n.text.startsWith("fetch(") &&
      n.parent?.type !== "await_expression"
    ) {
      hasFloatingFetch = true;
    }
    for (const c of n.namedChildren) walkBody(c);
  };
  walkBody(body);

  return hasAwait && !hasFloatingFetch;
}

function r5CodeSignal(line: number, root: SyntaxNode): string | null {
  const loop = findForLoopContaining(line, root);
  if (!loop) return null;

  const body = loop.childForFieldName("body");
  if (!body) return null;

  let syncCalls = 0;
  const walkBody = (n: SyntaxNode): void => {
    if (n.type === "call_expression" && /Sync$/.test(n.text)) syncCalls++;
    for (const c of n.namedChildren) walkBody(c);
  };
  walkBody(body);

  if (syncCalls === 1) {
    return "single sync call inside for-loop (sequential one-at-a-time pattern)";
  }
  return null;
}
