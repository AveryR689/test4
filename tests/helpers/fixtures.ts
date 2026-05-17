import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { analyzeFileAtRepoRoot } from "./analyze-file.js";
import type { Finding, RuleId } from "../../src/types/finding.js";

export interface FixtureExpectation {
  minFindings: number;
  rules: RuleId[];
  description?: string;
}

export interface FixtureCase {
  name: string;
  sourcePath: string;
  expected: FixtureExpectation;
}

const FIXTURE_ROOT = resolve(import.meta.dirname, "../../fixtures");

const SOURCE_FILES = ["bad.ts", "good.ts"] as const;

export async function loadFixtureCases(): Promise<FixtureCase[]> {
  const entries = await readdir(FIXTURE_ROOT, { withFileTypes: true });
  const cases: FixtureCase[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name === "README.md") continue;

    const dir = join(FIXTURE_ROOT, entry.name);
    const expectedPath = join(dir, "expected.json");
    let expected: FixtureExpectation;
    try {
      expected = JSON.parse(
        await readFile(expectedPath, "utf8"),
      ) as FixtureExpectation & { integrationOnly?: boolean };
    } catch {
      continue;
    }

    if (expected.integrationOnly) continue;

    const files = await readdir(dir);
    const source = SOURCE_FILES.find((f) => files.includes(f));
    if (!source) continue;

    cases.push({
      name: entry.name,
      sourcePath: `fixtures/${entry.name}/${source}`,
      expected,
    });
  }

  return cases.sort((a, b) => a.name.localeCompare(b.name));
}

export async function analyzeFixture(
  repoRoot: string,
  fixture: FixtureCase,
): Promise<Finding[]> {
  return analyzeFileAtRepoRoot(repoRoot, fixture.sourcePath);
}

export function assertFixture(
  findings: Finding[],
  expected: FixtureExpectation,
): void {
  const ruleIds = new Set(findings.map((f) => f.ruleId));

  if (findings.length < expected.minFindings) {
    throw new Error(
      `expected at least ${expected.minFindings} finding(s), got ${findings.length}`,
    );
  }

  for (const rule of expected.rules) {
    if (!ruleIds.has(rule)) {
      throw new Error(`expected rule ${rule} in findings`);
    }
  }

  if (expected.minFindings === 0 && findings.length > 0) {
    throw new Error(`expected no findings, got ${findings.length}`);
  }
}
