import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { isAsyncFunctionNode, touchesChanged, visitTree } from "./visit.js";

const FLOATING_CALLEE =
  /^(?:fetch|axios\.(?:get|post|put|patch|delete)|prisma\.\w+|db\.\w+)$/;

function calleeRootName(node: SyntaxNode | null): string {
  if (!node) return "";
  if (node.type === "identifier") return node.text;
  if (node.type === "member_expression") {
    const obj = node.childForFieldName("object");
    const prop = node.childForFieldName("property");
    if (obj?.type === "identifier" && prop) {
      return `${obj.text}.${prop.text}`;
    }
    if (prop) return prop.text;
  }
  return node.text;
}

function isLikelyPromiseCall(node: SyntaxNode): boolean {
  if (node.type !== "call_expression") return false;
  const fn = node.childForFieldName("function");
  const name = calleeRootName(fn);
  return FLOATING_CALLEE.test(name) || /^axios\./.test(name);
}

function isInsideAsync(node: SyntaxNode): boolean {
  let cur: SyntaxNode | null = node.parent;
  while (cur) {
    if (isAsyncFunctionNode(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

/** Expression statement call without await — common AI miss */
export function runR8FloatingPromise(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    if (node.type === "unary_expression" && node.text.startsWith("void")) {
      const inner = node.namedChildren[0];
      if (inner?.type === "call_expression" && isLikelyPromiseCall(inner)) {
        return;
      }
    }

    if (node.type !== "expression_statement") return;
    const expr = node.namedChildren[0];
    if (!expr || expr.type !== "call_expression") return;
    if (!isLikelyPromiseCall(expr)) return;

    const fn = expr.childForFieldName("function");
    if (fn?.type === "member_expression") {
      const prop = fn.childForFieldName("property")?.text;
      if (prop === "catch" || prop === "then" || prop === "finally") return;
    }

    if (!isInsideAsync(expr)) return;

    const parent = node.parent;
    if (parent?.type === "await_expression") return;

    if (!touchesChanged(node, changedLines)) return;

    findings.push(
      createFinding({
        ruleId: "R8",
        message:
          "Promise-returning call in async function without await — fire-and-forget risk",
        filePath,
        startLine: node.startPosition.row + 1,
        startColumn: node.startPosition.column + 1,
        endLine: node.endPosition.row + 1,
        endColumn: node.endPosition.column + 1,
        evidence: expr.text.split("\n")[0]?.slice(0, 80),
      }),
    );
  });

  return findings;
}
