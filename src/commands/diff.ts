import { analyzeDiff } from "../git/run-diff.js";
import { loadConfig } from "../config.js";
import { printHumanReport } from "../report/human.js";
import { printSarifReport } from "../report/sarif.js";
import { attachExplainToFindings } from "../report/explain.js";
import { logAnalysisComplete } from "../report/json-log.js";
import { FlowSentinelError } from "../errors.js";

export type OutputFormat = "human" | "sarif";

export interface DiffCommandOptions {
  cwd: string;
  base?: string;
  staged?: boolean;
  format?: OutputFormat;
  explain?: boolean;
  jsonLog?: boolean;
  showSuppressed?: boolean;
}

export async function runDiffCommand(
  options: DiffCommandOptions,
): Promise<number> {
  const start = Date.now();
  const config = await loadConfig(options.cwd);
  if (options.showSuppressed) {
    config.intent.logSuppressions = true;
  }
  const result = await analyzeDiff({
    cwd: options.cwd,
    base: options.base,
    staged: options.staged,
    config,
  });

  let findings = result.findings;
  if (options.explain && findings.length > 0) {
    findings = await attachExplainToFindings(options.cwd, findings);
  }

  const output = { findings, warnings: result.warnings };

  if (options.format === "sarif") {
    printSarifReport(output);
  } else {
    printHumanReport(output, { explain: options.explain });
  }

  if (options.jsonLog) {
    logAnalysisComplete(output, Date.now() - start);
  }

  if (findings.length > 0) return 1;
  return 0;
}

export function handleDiffError(err: unknown): number {
  if (err instanceof FlowSentinelError) {
    console.error(`error: ${err.message}`);
    return 2;
  }
  throw err;
}
