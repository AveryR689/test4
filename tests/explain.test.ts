import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildExplainSnippet } from "../src/report/explain.js";
import { createFinding } from "../src/types/finding.js";

const repoRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));

describe("explain reporter", () => {
  it("builds ASCII snippet for R1 fixture", async () => {
    const finding = createFinding({
      ruleId: "R1",
      message: "unreachable",
      filePath: "fixtures/analyze-diff-dead-log/bad.ts",
      startLine: 5,
      startColumn: 1,
      endLine: 5,
      endColumn: 1,
    });

    const snippet = await buildExplainSnippet(repoRoot, finding);
    expect(snippet.length).toBeGreaterThan(10);
    expect(snippet).toMatch(/control-flow|source context/i);
  });
});
