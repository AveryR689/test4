import { execa } from "execa";
import { InsufficientHistoryError } from "../errors.js";
import type { LoopConfig } from "../config.js";
import { isTestFile } from "../config.js";
import {
  createFinding,
  type AnalysisWarning,
  type Finding,
} from "../types/finding.js";

function lineOverlap(a: Set<number>, b: Set<number>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const line of a) {
    if (b.has(line)) inter++;
  }
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : inter / union;
}

async function runGit(cwd: string, args: string[]): Promise<string> {
  const result = await execa("git", args, { cwd, reject: false });
  if (result.exitCode !== 0) {
    throw new InsufficientHistoryError();
  }
  return result.stdout;
}

async function commitsTouchingFile(
  cwd: string,
  filePath: string,
  windowDays: number,
  limit: number,
): Promise<string[]> {
  const since = `${windowDays} days ago`;
  const out = await runGit(cwd, [
    "log",
    `--since=${since}`,
    "--follow",
    `--format=%H`,
    "-n",
    String(limit),
    "--",
    filePath,
  ]);
  return out
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Lines changed in commit for file (from patch hunks) */
async function changedLinesInCommit(
  cwd: string,
  commit: string,
  filePath: string,
): Promise<Set<number>> {
  const lines = new Set<number>();
  try {
    const patch = await runGit(cwd, ["show", commit, "-U0", "--", filePath]);
    let currentNewStart = 0;
    for (const line of patch.split("\n")) {
      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (hunk) {
        currentNewStart = parseInt(hunk[1]!, 10);
        continue;
      }
      if (line.startsWith("+") && !line.startsWith("+++")) {
        lines.add(currentNewStart);
        currentNewStart++;
      } else if (line.startsWith("-") && !line.startsWith("---")) {
        // deletion only — keep line pointer
      } else if (line.startsWith(" ")) {
        currentNewStart++;
      }
    }
  } catch {
    return lines;
  }
  return lines;
}

async function testsChangedInCommit(
  cwd: string,
  commit: string,
): Promise<boolean> {
  try {
    const names = await runGit(cwd, [
      "show",
      "--name-only",
      "--format=",
      commit,
    ]);
    return names
      .split("\n")
      .some((f) => f.trim() && isTestFile(f.trim()));
  } catch {
    return false;
  }
}

export async function runLoopHeuristics(
  cwd: string,
  filePaths: string[],
  loopConfig: Required<LoopConfig>,
): Promise<{ findings: Finding[]; warnings: AnalysisWarning[] }> {
  const findings: Finding[] = [];
  const warnings: AnalysisWarning[] = [];

  if (!loopConfig.enabled) {
    return { findings, warnings };
  }

  for (const filePath of filePaths) {
    if (isTestFile(filePath)) continue;

    let commits: string[];
    try {
      commits = await commitsTouchingFile(
        cwd,
        filePath,
        loopConfig.windowDays,
        Math.max(loopConfig.minCommits + 2, 10),
      );
    } catch {
      warnings.push({
        kind: "loop_skip",
        filePath,
        message: "insufficient git history for loop heuristics",
      });
      continue;
    }

    if (commits.length < loopConfig.minCommits) continue;

    const lineSets: Set<number>[] = [];
    for (const commit of [...commits].reverse()) {
      if (loopConfig.skipIfTestsChanged) {
        const testsTouched = await testsChangedInCommit(cwd, commit);
        if (testsTouched) {
          lineSets.length = 0;
          continue;
        }
      }
      const lineSet = await changedLinesInCommit(cwd, commit, filePath);
      if (lineSet.size === 0) continue;
      // Skip initial file-add commits (bulk + lines skew overlap metrics)
      if (lineSets.length === 0 && lineSet.size > 3) continue;
      lineSets.push(lineSet);
    }

    if (lineSets.length < loopConfig.minCommits) continue;

    let highOverlapPairs = 0;
    for (let i = 1; i < lineSets.length; i++) {
      if (
        lineOverlap(lineSets[i]!, lineSets[i - 1]!) >= loopConfig.overlapThreshold
      ) {
        highOverlapPairs++;
      }
    }

    if (highOverlapPairs >= loopConfig.minCommits - 1) {
      findings.push(
        createFinding({
          ruleId: "L1",
          message: `Possible fix loop: ${commits.length} commits in ${loopConfig.windowDays}d with overlapping churn on this file`,
          filePath,
          startLine: 1,
          startColumn: 1,
          endLine: 1,
          endColumn: 1,
          evidence: `${highOverlapPairs + 1} commits with >${Math.round(loopConfig.overlapThreshold * 100)}% line overlap`,
        }),
      );
    }
  }

  return { findings, warnings };
}
