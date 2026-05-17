import { createHash } from "node:crypto";

export const RULE_VERSION = "0.5.0";

export type RuleId =
  | "R1"
  | "R2"
  | "R3"
  | "R4"
  | "R5"
  | "R6"
  | "R7"
  | "R8"
  | "R9"
  | "R10"
  | "R11"
  | "PY1"
  | "PY2"
  | "CPP1"
  | "L1";

export interface Finding {
  id: string;
  ruleId: RuleId;
  message: string;
  filePath: string;
  startLine: number;
  startColumn: number;
  endLine: number;
  endColumn: number;
  evidence?: string;
  explain?: string;
}

export interface AnalysisWarning {
  kind: "parse_skip" | "info" | "loop_skip";
  filePath?: string;
  message: string;
}

export interface AnalysisResult {
  findings: Finding[];
  warnings: AnalysisWarning[];
}

export function makeFindingId(
  ruleId: RuleId,
  filePath: string,
  startLine: number,
  startColumn: number,
): string {
  const payload = `${ruleId}|${filePath}|${startLine}|${startColumn}|${RULE_VERSION}`;
  return createHash("sha256").update(payload).digest("hex").slice(0, 16);
}

export function createFinding(input: Omit<Finding, "id">): Finding {
  return {
    ...input,
    id: makeFindingId(input.ruleId, input.filePath, input.startLine, input.startColumn),
  };
}
