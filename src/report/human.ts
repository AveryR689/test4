import type { AnalysisResult, Finding } from "../types/finding.js";

function formatFinding(f: Finding): string {
  const loc = `${f.filePath}:${f.startLine}:${f.startColumn}`;
  return `${loc}  [${f.ruleId}] ${f.id}  ${f.message}`;
}

export function printHumanReport(
  result: AnalysisResult,
  opts?: { explain?: boolean },
): void {
  for (const w of result.warnings) {
    const prefix = w.filePath ? `${w.filePath}: ` : "";
    console.warn(`warning: ${prefix}${w.message}`);
  }

  if (result.findings.length === 0) {
    if (result.warnings.length === 0) {
      console.log("flow-sentinel: no findings");
    } else {
      console.log("flow-sentinel: no findings (some files skipped)");
    }
    return;
  }

  for (const f of result.findings) {
    console.log(formatFinding(f));
    if (f.evidence) {
      console.log(`  evidence: ${f.evidence}`);
    }
    if (opts?.explain && f.explain) {
      console.log(f.explain.split("\n").map((l) => `  ${l}`).join("\n"));
    }
  }

  console.log(`\n${result.findings.length} finding(s)`);
}
