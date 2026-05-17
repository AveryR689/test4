import type { AnalysisResult } from "../types/finding.js";

export interface JsonLogEntry {
  level: "info" | "warn" | "error";
  event: string;
  ruleId?: string;
  filePath?: string;
  ms?: number;
  message?: string;
}

export function emitJsonLog(entry: JsonLogEntry): void {
  console.error(JSON.stringify({ ts: new Date().toISOString(), ...entry }));
}

export function logAnalysisComplete(
  result: AnalysisResult,
  ms: number,
): void {
  emitJsonLog({
    level: "info",
    event: "analysis_complete",
    ms,
    message: `${result.findings.length} finding(s), ${result.warnings.length} warning(s)`,
  });
}
