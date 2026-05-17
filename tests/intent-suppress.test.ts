import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { parseSource } from "../src/parse/treesitter.js";
import { runR8FloatingPromise } from "../src/rules/r8-floating-promise.js";
import { runR5AsyncBlock } from "../src/rules/r5-async-block.js";
import { suppressFindings } from "../src/intent/suppress.js";
import { analyzeFileAtRepoRoot } from "./helpers/analyze-file.js";

const root = resolve(import.meta.dirname, "..");

function allLines(source: string): Set<number> {
  const n = source.split("\n").length;
  return new Set(Array.from({ length: n }, (_, i) => i + 1));
}

describe("intent suppression", () => {
  it("does not flag R8 when void fetch marks intentional fire-and-forget", async () => {
    const rel = "tests/ai-misses/samples/09-floating-promise-intentional.ts";
    const source = await readFile(resolve(root, rel), "utf8");
    const tree = parseSource(source, rel);
    const raw = runR8FloatingPromise(tree, rel, allLines(source));
    expect(raw.some((f) => f.ruleId === "R8")).toBe(false);
  });

  it("suppresses R8 with flow-sentinel:ignore comment", async () => {
    const source = `
export async function notify(urls: string[]) {
  for (const url of urls) {
    fetch(url); // flow-sentinel:ignore R8
  }
}
`;
    const rel = "notify.ts";
    const tree = parseSource(source, rel);
    const raw = runR8FloatingPromise(tree, rel, allLines(source));
    const kept = suppressFindings(
      raw,
      { source, filePath: rel, commitMessages: [], root: tree },
      [],
    );
    expect(kept).toHaveLength(0);
  });

  it("suppresses R8 when commit message says fire-and-forget", async () => {
    const rel = "tests/ai-misses/samples/09-floating-promise.ts";
    const source = await readFile(resolve(root, rel), "utf8");
    const tree = parseSource(source, rel);
    const raw = runR8FloatingPromise(tree, rel, allLines(source));

    const kept = suppressFindings(
      raw,
      {
        source,
        filePath: rel,
        commitMessages: ["analytics: fire-and-forget beacon pings"],
        root: tree,
      },
      [],
    );
    expect(kept.some((f) => f.ruleId === "R8")).toBe(false);
  });

  it("still flags R8 on real fault without intent signals", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/09-floating-promise.ts",
    );
    expect(findings.some((f) => f.ruleId === "R8")).toBe(true);
  });

  it("suppresses R5 with sequential sync comment", async () => {
    const source = `
import { readFileSync } from "node:fs";
export async function load(paths: string[]) {
  for (const p of paths) {
    readFileSync(p, "utf8"); // sequential: one file at a time, sync ok
  }
}
`;
    const rel = "seq.ts";
    const tree = parseSource(source, rel);
    const raw = runR5AsyncBlock(tree, rel, allLines(source));
    const kept = suppressFindings(
      raw,
      { source, filePath: rel, commitMessages: [], root: tree },
      [],
    );
    expect(kept.some((f) => f.ruleId === "R5")).toBe(false);
  });
});
