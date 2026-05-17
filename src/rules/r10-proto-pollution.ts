import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { touchesChanged, visitTree } from "./visit.js";

const DANGEROUS_KEYS = new Set(["__proto__", "prototype", "constructor"]);

function textHasProtoGuard(text: string): boolean {
  return /__proto__|['"]prototype['"]|['"]constructor['"]/.test(text);
}

function isDynamicKeyAssignment(node: SyntaxNode): boolean {
  if (node.type !== "assignment_expression") return false;
  const left = node.childForFieldName("left");
  if (left?.type === "member_expression") {
    const prop = left.childForFieldName("property");
    if (prop?.type === "property_identifier" && DANGEROUS_KEYS.has(prop.text)) {
      return true;
    }
  }
  if (left?.type === "subscript_expression") {
    const index = left.childForFieldName("index");
    if (index?.type === "string" && DANGEROUS_KEYS.has(index.text.replace(/['"]/g, ""))) {
      return true;
    }
  }
  return false;
}

function isObjectKeysLoop(node: SyntaxNode): boolean {
  if (node.type === "for_in_statement" || node.type === "for_of_statement") {
    const right = node.childForFieldName("right");
    return right?.text.includes("Object.keys") ?? false;
  }
  return false;
}

function loopAssignsTargetSubscript(loop: SyntaxNode): boolean {
  const body = loop.childForFieldName("body");
  if (!body) return false;
  let found = false;
  visitTree(body, (n) => {
    if (n.type !== "assignment_expression") return;
    const left = n.childForFieldName("left");
    if (left?.type === "subscript_expression") found = true;
    if (left?.type === "member_expression") {
      const obj = left.childForFieldName("object");
      if (obj?.type === "identifier") found = true;
    }
  });
  return found;
}

export function runR10ProtoPollution(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];

  visitTree(root, (node) => {
    if (isDynamicKeyAssignment(node) && touchesChanged(node, changedLines)) {
      findings.push(
        createFinding({
          ruleId: "R10",
          message:
            "Assignment to __proto__, prototype, or constructor — prototype pollution risk",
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

    if (
      (node.type === "call_expression" &&
        node.text.startsWith("Object.assign") &&
        touchesChanged(node, changedLines))
    ) {
      const args = node.namedChildren.filter((c) => c.type !== "(" && c.type !== ")");
      if (args.length >= 2) {
        findings.push(
          createFinding({
            ruleId: "R10",
            message:
              "Object.assign with external input — validate keys; block __proto__ / constructor",
            filePath,
            startLine: node.startPosition.row + 1,
            startColumn: node.startPosition.column + 1,
            endLine: node.endPosition.row + 1,
            endColumn: node.endPosition.column + 1,
            evidence: node.text.split("\n")[0]?.slice(0, 80),
          }),
        );
      }
      return;
    }

    if (isObjectKeysLoop(node) && loopAssignsTargetSubscript(node)) {
      const body = node.childForFieldName("body");
      if (body && textHasProtoGuard(body.text)) return;
      if (!touchesChanged(node, changedLines)) return;
      findings.push(
        createFinding({
          ruleId: "R10",
          message:
            "Dynamic merge from Object.keys without __proto__/constructor guard — prototype pollution risk",
          filePath,
          startLine: node.startPosition.row + 1,
          startColumn: node.startPosition.column + 1,
          endLine: node.endPosition.row + 1,
          endColumn: node.endPosition.column + 1,
          evidence: node.text.split("\n")[0]?.slice(0, 60),
        }),
      );
    }
  });

  return findings;
}
