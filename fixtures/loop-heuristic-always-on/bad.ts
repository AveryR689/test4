/**
 * Whether to run git churn / fix-loop heuristics (Phase 2 sketch).
 * AI review: "Makes sense to gate on history depth" — missed literal true.
 */
export function shouldRunLoopHeuristics(
  staged: boolean,
  commitDepth: number,
): boolean {
  // TODO: remove after tuning thresholds
  if (true) {
    return commitDepth >= 3;
  }

  return staged && commitDepth >= 3;
}
