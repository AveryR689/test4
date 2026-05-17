import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { runFileAnalysis } from "../../src/analyze/dispatch.js";
import { allLinesInSource } from "../../src/analyze/line-utils.js";
import type { Finding } from "../../src/types/finding.js";
import type { ResolvedConfig } from "../../src/config.js";

const TEST_CONFIG: ResolvedConfig = {
  ignore: [],
  rules: {
    R1: true,
    R2: true,
    R3: true,
    R4: true,
    R5: true,
    R6: true,
    R7: true,
    R8: true,
    R9: true,
    R10: true,
    R11: true,
    PY1: true,
    PY2: true,
    CPP1: true,
    L1: true,
  },
  loop: {
    enabled: false,
    minCommits: 3,
    windowDays: 7,
    overlapThreshold: 0.5,
    skipIfTestsChanged: true,
  },
  intent: {
    enabled: false,
    useCommitMessages: false,
    logSuppressions: false,
  },
};

export async function analyzeFileAtRepoRoot(
  repoRoot: string,
  relativePath: string,
): Promise<Finding[]> {
  const source = await readFile(resolve(repoRoot, relativePath), "utf8");
  return runFileAnalysis(
    source,
    relativePath,
    allLinesInSource(source),
    TEST_CONFIG,
  );
}
