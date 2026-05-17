import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { touchesChanged, visitTree } from "./visit.js";

function isEmptyCatchBody(body: SyntaxNode | null): boolean {
  if (!body) return true;
  if (body.type !== "statement_block") return false;
  const meaningful = body.namedChildren.filter(
    (c) => c.type !== "comment",
  );
  return meaningful.length === 0;
}

export function runR6EmptyCatch(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    if (node.type !== "catch_clause") return;
    const body =
      node.childForFieldName("body") ??
      node.namedChildren.find((c) => c.type === "statement_block") ??
      null;
    if (!isEmptyCatchBody(body)) return;
    if (!touchesChanged(node, changedLines)) return;

    findings.push(
      createFinding({
        ruleId: "R6",
        message: "Empty catch block swallows errors — log, rethrow, or handle",
        filePath,
        startLine: node.startPosition.row + 1,
        startColumn: node.startPosition.column + 1,
        endLine: node.endPosition.row + 1,
        endColumn: node.endPosition.column + 1,
        evidence: "catch () {}",
      }),
    );
  });

  return findings;
}
