import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { touchesChanged, visitTree } from "./visit.js";

const SQL_KEYWORD = /\b(?:SELECT|INSERT|UPDATE|DELETE|DROP|UNION)\b/i;

function stringLooksLikeSql(text: string): boolean {
  return SQL_KEYWORD.test(text);
}

function isDynamicSqlConcat(node: SyntaxNode): boolean {
  if (node.type !== "binary_expression") return false;
  const op = node.childForFieldName("operator") ?? node.children.find((c) => c.text === "+");
  if (!op || op.text !== "+") return false;

  const left = node.childForFieldName("left");
  const right = node.childForFieldName("right");
  if (!left || !right) return false;

  const leftText = left.text;
  const rightText = right.text;

  const leftSql = left.type === "string" && stringLooksLikeSql(leftText);
  const rightSql = right.type === "string" && stringLooksLikeSql(rightText);
  const leftVar = left.type === "identifier" || left.type === "member_expression";
  const rightVar =
    right.type === "identifier" || right.type === "member_expression";

  return (leftSql && rightVar) || (rightSql && leftVar);
}

export function runR7SqlConcat(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    if (!isDynamicSqlConcat(node) || !touchesChanged(node, changedLines)) return;
    findings.push(
      createFinding({
        ruleId: "R7",
        message:
          "SQL built via string concatenation with variables — use parameterized queries",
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
