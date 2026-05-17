/**
 * Map analysis outcome to CLI exit code (simplified from runDiffCommand).
 * AI review: "Good separation of fatal vs findings" — missed unreachable return.
 */
export function exitCodeForAnalysis(
  findingCount: number,
  fatal: boolean,
): number {
  if (fatal) {
    throw new Error("fatal: cannot complete analysis");
  }

  if (findingCount > 0) {
    return 1;
  }

  return 0;
  return 2;
}
