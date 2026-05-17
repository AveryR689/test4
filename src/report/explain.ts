import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  collectStatements,
  getFunctionBodies,
  isTerminatorStatement,
} from "../cfg/builder.js";
import { parseSource } from "../parse/treesitter.js";
import type { Finding } from "../types/finding.js";

function findBodyContainingLine(
  root: ReturnType<typeof parseSource>,
  line: number,
): import("../parse/treesitter.js").SyntaxNode | null {
  for (const body of getFunctionBodies(root)) {
    const start = body.startPosition.row + 1;
    const end = body.endPosition.row + 1;
    if (line >= start && line <= end) return body;
  }
  return null;
}

export async function buildExplainSnippet(
  cwd: string,
  finding: Finding,
): Promise<string> {
  const absPath = resolve(cwd, finding.filePath);
  let source: string;
  try {
    source = await readFile(absPath, "utf8");
  } catch {
    return `(could not read ${finding.filePath} for explain)`;
  }

  const root = parseSource(source, finding.filePath);
  const body = findBodyContainingLine(root, finding.startLine);
  if (!body) {
    const lines = source.split("\n");
    const start = Math.max(0, finding.startLine - 3);
    const end = Math.min(lines.length, finding.startLine + 2);
    const snippet = lines
      .slice(start, end)
      .map((l, i) => {
        const n = start + i + 1;
        const mark = n === finding.startLine ? ">" : " ";
        return `${mark} ${String(n).padStart(4)} | ${l}`;
      })
      .join("\n");
    return `source context:\n${snippet}`;
  }

  const statements = collectStatements(body);
  const lines: string[] = ["control-flow (statements in order):"];

  for (const span of statements) {
    const term = isTerminatorStatement(span.node);
    const unreachable =
      term &&
      statements.some(
        (s) =>
          s.startLine > span.startLine &&
          s.startLine <= finding.startLine &&
          s.startLine > span.startLine,
      );
    const hit = span.startLine === finding.startLine;
    const flags = [
      term ? "TERMINATOR" : null,
      unreachable ? "unreachable-after" : null,
      hit ? "FINDING" : null,
    ]
      .filter(Boolean)
      .join(", ");
    const preview = span.node.text.split("\n")[0]!.slice(0, 60);
    lines.push(
      `  L${span.startLine}${flags ? ` [${flags}]` : ""}: ${preview}`,
    );
  }

  return lines.join("\n");
}

export async function attachExplainToFindings(
  cwd: string,
  findings: Finding[],
): Promise<Finding[]> {
  return Promise.all(
    findings.map(async (f) => ({
      ...f,
      explain: await buildExplainSnippet(cwd, f),
    })),
  );
}
