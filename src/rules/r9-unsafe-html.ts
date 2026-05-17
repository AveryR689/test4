import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { touchesChanged, visitTree } from "./visit.js";

const DOM_SINKS = new Set([
  "innerHTML",
  "outerHTML",
  "insertAdjacentHTML",
]);

function isSafeLiteralRhs(node: SyntaxNode | null): boolean {
  if (!node) return false;
  if (node.type === "string") return !node.text.includes("${");
  if (node.type === "template_string") {
    return node.namedChildren.every((c) => c.type === "string_fragment");
  }
  return false;
}

function assignmentToDomSink(node: SyntaxNode): string | null {
  if (node.type !== "assignment_expression") return null;
  const left = node.childForFieldName("left");
  if (left?.type !== "member_expression") return null;
  const prop = left.childForFieldName("property");
  if (prop?.type === "property_identifier" && DOM_SINKS.has(prop.text)) {
    return prop.text;
  }
  return null;
}

function isDangerousWriteCall(node: SyntaxNode): boolean {
  if (node.type !== "call_expression") return false;
  const fn = node.childForFieldName("function");
  if (fn?.type !== "member_expression") return false;
  const prop = fn.childForFieldName("property");
  return prop?.text === "write" && fn.text.startsWith("document.");
}

export function runR9UnsafeHtml(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    if (node.type === "jsx_attribute") {
      const name = node.childForFieldName("name") ?? node.namedChildren[0];
      if (name?.text !== "dangerouslySetInnerHTML") return;
      const value = node.childForFieldName("value");
      const expr =
        value?.type === "jsx_expression" ? value.namedChildren[0] : value;
      if (isSafeLiteralRhs(expr ?? null)) return;
      if (!touchesChanged(node, changedLines)) return;
      findings.push(
        createFinding({
          ruleId: "R9",
          message:
            "dangerouslySetInnerHTML with dynamic content — XSS risk; sanitize or use safe DOM APIs",
          filePath,
          startLine: node.startPosition.row + 1,
          startColumn: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endColumn: node.endPosition.column + 1,
          evidence: node.text.split("\n")[0]?.slice(0, 80),
        }),
      );
      return;
    }

    const sink = assignmentToDomSink(node);
    if (sink) {
      const rhs = node.childForFieldName("right");
      if (isSafeLiteralRhs(rhs)) return;
      if (!touchesChanged(node, changedLines)) return;
      findings.push(
        createFinding({
          ruleId: "R9",
          message: `Assignment to ${sink} with untrusted content — XSS risk`,
          filePath,
          startLine: node.startPosition.row + 1,
          startColumn: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endColumn: node.endPosition.column + 1,
          evidence: node.text.split("\n")[0]?.slice(0, 80),
        }),
      );
      return;
    }

    if (isDangerousWriteCall(node) && touchesChanged(node, changedLines)) {
      findings.push(
        createFinding({
          ruleId: "R9",
          message: "document.write with dynamic content — XSS risk",
          filePath,
          startLine: node.startPosition.row + 1,
          startColumn: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endColumn: node.endPosition.column + 1,
          evidence: node.text.split("\n")[0]?.slice(0, 80),
        }),
      );
    }
  });

  return findings;
}
