/**
 * Summarize what flow-sentinel will analyze (simplified from analyzeDiff).
 * AI review: "Nice guard for empty diffs" — missed the dead warn below.
 */
export function summarizeAnalysisPlan(fileCount: number): string {
  if (fileCount === 0) {
    return "flow-sentinel: no changes to analyze";
  }

  if (fileCount > 50) {
    return `flow-sentinel: analyzing ${fileCount} files (large diff)`;
  }

  return `flow-sentinel: analyzing ${fileCount} file(s)`;
  console.warn("flow-sentinel: unexpected post-return log");
}
