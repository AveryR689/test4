import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { isAsyncFunctionNode, touchesChanged, visitTree } from "./visit.js";

const RELATIONAL_OPS = new Set([">=", "<=", ">", "<", "==", "===", "!=", "!=="]);

function identifiersInCondition(node: SyntaxNode | null): Set<string> {
  const ids = new Set<string>();
  if (!node) return ids;
  visitTree(unwrapCondition(node!), (n) => {
    if (n.type === "identifier") ids.add(n.text);
  });
  return ids;
}

function unwrapCondition(condition: SyntaxNode): SyntaxNode {
  if (
    condition.type === "parenthesized_expression" &&
    condition.namedChildCount > 0
  ) {
    return condition.namedChildren[0] ?? condition;
  }
  return condition;
}

function conditionIsCheckThenAct(condition: SyntaxNode): boolean {
  const inner = unwrapCondition(condition);
  if (inner.type !== "binary_expression") return false;
  const op = inner.childForFieldName("operator");
  return op ? RELATIONAL_OPS.has(op.text) : false;
}

function blockHasAwaitThenMutate(
  block: SyntaxNode,
  watchedIds: Set<string>,
): boolean {
  let sawAwait = false;
  let found = false;

  const walk = (node: SyntaxNode): void => {
    if (found) return;
    if (node.type === "await_expression") {
      sawAwait = true;
    }
    if (
      sawAwait &&
      (node.type === "assignment_expression" ||
        node.type === "augmented_assignment_expression")
    ) {
      const left = node.childForFieldName("left");
      if (left?.type === "identifier" && watchedIds.has(left.text)) {
        found = true;
        return;
      }
    }
    if (node.type === "update_expression") {
      const arg = node.childForFieldName("argument") ?? node.namedChildren[0];
      if (sawAwait && arg?.type === "identifier" && watchedIds.has(arg.text)) {
        found = true;
        return;
      }
    }
    for (const child of node.namedChildren) walk(child);
  };

  walk(block);
  return found;
}

export function runR11ToctouRace(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    if (!isAsyncFunctionNode(node)) return;
    const body = node.childForFieldName("body");
    if (!body) return;

    visitTree(body, (inner) => {
      if (inner.type !== "if_statement") return;
      const condition = inner.childForFieldName("condition");
      const consequent = inner.childForFieldName("consequence");
      if (!condition || !consequent) return;
      if (!conditionIsCheckThenAct(condition)) return;

      const watched = identifiersInCondition(condition);
      if (watched.size === 0) return;

      const block =
        consequent.type === "statement_block" ? consequent : consequent;
      if (!blockHasAwaitThenMutate(block, watched)) return;
      if (!touchesChanged(inner, changedLines)) return;

      findings.push(
        createFinding({
          ruleId: "R11",
          message:
            "Check-then-await-then-mutate on shared state — TOCTOU / race risk under concurrency",
          filePath,
          startLine: inner.startPosition.row + 1,
          startColumn: inner.startPosition.column + 1,
          endLine: inner.endPosition.row + 1,
          endColumn: inner.endPosition.column + 1,
          evidence: inner.text.split("\n")[0]?.slice(0, 80),
        }),
      );
    });
  });

  return findings;
}
