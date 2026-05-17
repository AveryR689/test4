#!/usr/bin/env node
/**
 * Compare flow-sentinel vs ESLint on golden fixtures.
 * Optional devDependency: eslint @typescript-eslint/parser
 */
import { readFile, readdir } from "node:fs/promises";
import { join, resolve } from "node:path";
import { execa } from "execa";
import { fileURLToPath } from "node:url";
import { analyzeFileAtRepoRoot } from "../tests/helpers/analyze-file.js";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const fixturesDir = join(repoRoot, "fixtures");

async function runEslint(filePath: string): Promise<number> {
  try {
    const { exitCode } = await execa(
      "npx",
      ["eslint", filePath, "--format", "json", "--no-error-on-unmatched-pattern"],
      { cwd: repoRoot, reject: false },
    );
    return exitCode === 0 ? 0 : 1;
  } catch {
    return -1;
  }
}

async function main(): Promise<void> {
  const entries = await readdir(fixturesDir, { withFileTypes: true });
  const rows: string[] = [
    "| Fixture | flow-sentinel | ESLint |",
    "|---------|---------------|--------|",
  ];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const dir = join(fixturesDir, entry.name);
    const files = await readdir(dir);
    const source = ["bad.ts", "good.ts"].find((f) => files.includes(f));
    if (!source) continue;

    const rel = `fixtures/${entry.name}/${source}`;
    const findings = await analyzeFileAtRepoRoot(repoRoot, rel);
    const fsCount = findings.length;

    const abs = join(repoRoot, rel);
    const eslintStatus = await runEslint(abs);
    const eslintCell =
      eslintStatus < 0 ? "n/a (eslint not installed)" : String(eslintStatus);

    rows.push(`| ${entry.name} | ${fsCount} finding(s) | ${eslintCell} |`);
  }

  console.log(rows.join("\n"));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
