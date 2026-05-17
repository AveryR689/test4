import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { analyzeFileAtRepoRoot } from "./helpers/analyze-file.js";

const root = resolve(import.meta.dirname, "..");

describe("rules R9–R11", () => {
  it("R9 flags innerHTML with variable", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/10-unsafe-innerhtml.ts",
    );
    expect(findings.some((f) => f.ruleId === "R9")).toBe(true);
  });

  it("R10 flags Object.keys merge without proto guard", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/12-prototype-pollution.ts",
    );
    expect(findings.some((f) => f.ruleId === "R10")).toBe(true);
  });

  it("R11 flags check-await-mutate race", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/11-race-double-check.ts",
    );
    expect(findings.some((f) => f.ruleId === "R11")).toBe(true);
  });
});
