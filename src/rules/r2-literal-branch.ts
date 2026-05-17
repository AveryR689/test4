import type { SyntaxNode } from "../parse/treesitter.js";
import { nodeTouchesChangedLines } from "../parse/diff-map.js";
import { createFinding, type Finding } from "../types/finding.js";

function isLiteralBoolean(node: SyntaxNode | null): "true" | "false" | null {
  if (!node) return null;
  if (node.type === "true") return "true";
  if (node.type === "false") return "false";
  if (node.type === "parenthesized_expression" && node.namedChildCount > 0) {
    return isLiteralBoolean(node.namedChildren[0] ?? null);
  }
  const text = node.text.trim();
  if (text === "true") return "true";
  if (text === "false") return "false";
  return null;
}

export function runR2LiteralBranch(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  const visit = (node: SyntaxNode): void => {
    if (node.type === "if_statement") {
      const condition = node.childForFieldName("condition");
      const literal = isLiteralBoolean(condition);
      const startLine = node.startPosition.row + 1;
      const endLine = node.endPosition.row + 1;

      if (
        literal &&
        nodeTouchesChangedLines(startLine, endLine, changedLines)
      ) {
        findings.push(
          createFinding({
            ruleId: "R2",
            message: `Branch condition is always \`${literal}\` (dead branch likely)`,
            filePath,
            startLine,
            startColumn: node.startPosition.column + 1,
            endLine,
            endColumn: node.endPosition.column + 1,
            evidence: `if (${literal})`,
          }),
        );
      }
    }

    for (const child of node.namedChildren) visit(child);
  };

  visit(root);
  return findings;
}
