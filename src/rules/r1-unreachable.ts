import {
  collectStatements,
  getFunctionBodies,
  isTerminatorStatement,
} from "../cfg/builder.js";
import type { SyntaxNode } from "../parse/treesitter.js";
import { nodeTouchesChangedLines } from "../parse/diff-map.js";
import { createFinding, type Finding } from "../types/finding.js";

export function runR1Unreachable(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  for (const body of getFunctionBodies(root)) {
    const statements = collectStatements(body);
    let terminated = false;

    for (const { node, startLine, endLine } of statements) {
      if (terminated) {
        if (!nodeTouchesChangedLines(startLine, endLine, changedLines)) continue;

        findings.push(
          createFinding({
            ruleId: "R1",
            message: "Unreachable code after return, throw, or process.exit()",
            filePath,
            startLine: node.startPosition.row + 1,
            startColumn: node.startPosition.column + 1,
            endLine: node.endPosition.row + 1,
            endColumn: node.endPosition.column + 1,
            evidence: node.text.split("\n")[0]?.slice(0, 80),
          }),
        );
        continue;
      }

      if (isTerminatorStatement(node)) {
        terminated = true;
      }
    }
  }

  return findings;
}
