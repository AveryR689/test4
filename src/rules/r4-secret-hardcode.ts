import type { SyntaxNode } from "../parse/treesitter.js";
import { createFinding, type Finding } from "../types/finding.js";
import { touchesChanged, visitTree } from "./visit.js";

/** High-confidence secret patterns (string literal content) */
const SECRET_PATTERNS: { re: RegExp; label: string }[] = [
  { re: /sk_live_[0-9a-zA-Z._-]{4,}/, label: "Stripe live secret key" },
  { re: /sk_test_[0-9a-zA-Z._-]{4,}/, label: "Stripe test secret key" },
  { re: /AKIA[0-9A-Z]{16}/, label: "AWS access key id" },
  { re: /ghp_[0-9a-zA-Z]{20,}/, label: "GitHub personal access token" },
  { re: /gho_[0-9a-zA-Z]{20,}/, label: "GitHub OAuth token" },
  { re: /xox[baprs]-[0-9a-zA-Z-]{10,}/, label: "Slack token" },
  { re: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/, label: "Private key block" },
  {
    re: /(?:api[_-]?key|api[_-]?secret|auth[_-]?token)\s*[:=]\s*["'][^"']{8,}["']/i,
    label: "Hardcoded API key assignment",
  },
];

function matchSecret(value: string): { label: string } | null {
  for (const { re, label } of SECRET_PATTERNS) {
    if (re.test(value)) return { label };
  }
  return null;
}

function checkStringLiteral(
  node: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
  findings: Finding[],
): void {
  if (node.type !== "string" && node.type !== "template_string") return;
  if (node.type === "template_string" && node.text.includes("${")) return;

  const raw = node.text;
  const unquoted = raw.replace(/^['"`]|['"`]$/g, "").replace(/\\n/g, "\n");
  const hit = matchSecret(unquoted);
  if (!hit || !touchesChanged(node, changedLines)) return;

  findings.push(
    createFinding({
      ruleId: "R4",
      message: `Possible hardcoded secret (${hit.label})`,
      filePath,
      startLine: node.startPosition.row + 1,
      startColumn: node.startPosition.column + 1,
      endLine: node.endPosition.row + 1,
      endColumn: node.endPosition.column + 1,
      evidence: raw.length > 60 ? `${raw.slice(0, 40)}…` : raw,
    }),
  );
}

export function runR4SecretHardcode(
  root: SyntaxNode,
  filePath: string,
  changedLines: Set<number>,
): Finding[] {
  const findings: Finding[] = [];
  visitTree(root, (node) =>
    checkStringLiteral(node, filePath, changedLines, findings),
  );
  return findings;
}
