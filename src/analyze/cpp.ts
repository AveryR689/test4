import { createFinding, type Finding } from "../types/finding.js";
import type { ResolvedConfig } from "../config.js";
import { touchesChangedLine } from "./line-utils.js";

const UNSAFE_COPY = /\b(strcpy|strcat|gets|sprintf|wcscpy|wcscat)\s*\(/;

const SAFE_ALTERNATIVES: Record<string, string> = {
  strcpy: "strncpy or std::string",
  strcat: "strncat or std::string",
  gets: "fgets or std::getline",
  sprintf: "snprintf",
  wcscpy: "wcsncpy",
  wcscat: "wcsncat",
};

export function runCppAnalysis(
  source: string,
  filePath: string,
  changedLines: Set<number>,
  config: ResolvedConfig,
): Finding[] {
  if (config.rules.CPP1 === false) return [];

  const findings: Finding[] = [];
  const lines = source.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1;
    const line = lines[i]!;
    const m = UNSAFE_COPY.exec(line);
    if (!m) continue;
    if (line.trim().startsWith("//")) continue;
    if (!touchesChangedLine(lineNum, changedLines)) continue;

    const fn = m[1]!;
    findings.push(
      createFinding({
        ruleId: "CPP1",
        message: `Unsafe ${fn}() — use ${SAFE_ALTERNATIVES[fn] ?? "bounds-checked alternative"}`,
        filePath,
        startLine: lineNum,
        startColumn: (m.index ?? 0) + 1,
        endLine: lineNum,
        endColumn: line.length + 1,
        evidence: line.trim().slice(0, 80),
      }),
    );
  }

  return findings;
}
