import type { ResolvedConfig } from "../config.js";
import type { Finding } from "../types/finding.js";
import {
  isCpp,
  isPython,
  isTypeScriptOrJavaScript,
} from "./languages.js";
import { runPythonAnalysis } from "./python.js";
import { runCppAnalysis } from "./cpp.js";
import { parseSource } from "../parse/treesitter.js";
import { runRules } from "../rules/registry.js";
import { isAnalyzablePath } from "../parse/treesitter.js";

export { isAnalyzableLanguage } from "./languages.js";

export function canAnalyzeFile(filePath: string): boolean {
  return isAnalyzablePath(filePath) || isPython(filePath) || isCpp(filePath);
}

export function runFileAnalysis(
  source: string,
  filePath: string,
  changedLines: Set<number>,
  config: ResolvedConfig,
): Finding[] {
  if (isTypeScriptOrJavaScript(filePath)) {
    const root = parseSource(source, filePath);
    return runRules(root, filePath, changedLines, config);
  }

  if (isPython(filePath)) {
    return runPythonAnalysis(source, filePath, changedLines, config);
  }

  if (isCpp(filePath)) {
    return runCppAnalysis(source, filePath, changedLines, config);
  }

  return [];
}
