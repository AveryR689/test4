import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { touchesChanged, visitTree } from "./visit.js";

function isEvalCall(node: SyntaxNode): boolean {
  if (node.type !== "call_expression") return false;
  const fn = node.childForFieldName("function");
  return fn?.type === "identifier" && fn.text === "eval";
}

function isNewFunction(node: SyntaxNode): boolean {
  if (node.type !== "new_expression") return false;
  const ctor = node.childForFieldName("constructor");
  return ctor?.type === "identifier" && ctor.text === "Function";
}

export function runR3NoEval(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    const hit = isEvalCall(node) || isNewFunction(node);
    if (!hit || !touchesChanged(node, changedLines)) return;

    const kind = isNewFunction(node) ? "new Function()" : "eval()";
    findings.push(
      createFinding({
        ruleId: "R3",
        message: `Dynamic code execution via ${kind} — use JSON.parse or a safe parser`,
        filePath,
        startLine: node.startPosition.row + 1,
        startColumn: node.startPosition.column + 1,
        endLine: node.endPosition.row + 1,
        endColumn: node.endPosition.column + 1,
        evidence: node.text.split("\n")[0]?.slice(0, 80),
      }),
    );
  });

  return findings;
}
