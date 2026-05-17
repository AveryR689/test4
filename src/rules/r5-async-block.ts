import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { isAsyncFunctionNode, touchesChanged, visitTree } from "./visit.js";

function calleeName(node: SyntaxNode | null): string {
  if (!node) return "";
  if (node.type === "identifier") return node.text;
  if (node.type === "property_identifier") return node.text;
  if (node.type === "member_expression") {
    const prop = node.childForFieldName("property");
    const obj = node.childForFieldName("object");
    return prop ? `${calleeName(obj)}.${prop.text}` : node.text;
  }
  return node.text;
}

function isBlockingCall(node: SyntaxNode): boolean {
  if (node.type !== "call_expression") return false;
  const fn = node.childForFieldName("function");
  const name = calleeName(fn);
  if (/Sync$/.test(name)) return true;
  if (/^(?:exec|spawn)$/.test(name.split(".").pop() ?? "")) return true;
  return false;
}

function getAsyncBodies(root: SyntaxNode): SyntaxNode[] {
  const bodies: SyntaxNode[] = [];
  visitTree(root, (node) => {
    if (!isAsyncFunctionNode(node)) return;
    const body = node.childForFieldName("body");
    if (body) bodies.push(body);
  });
  return bodies;
}

export function runR5AsyncBlock(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  for (const body of getAsyncBodies(root)) {
    visitTree(body, (node) => {
      if (!isBlockingCall(node) || !touchesChanged(node, changedLines)) return;
      findings.push(
        createFinding({
          ruleId: "R5",
          message:
            "Blocking synchronous call inside async function — stalls the event loop",
          filePath,
          startLine: node.startPosition.row + 1,
          startColumn: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endColumn: node.endPosition.column + 1,
          evidence: node.text.split("\n")[0]?.slice(0, 80),
        }),
      );
    });
  }

  return findings;
}
