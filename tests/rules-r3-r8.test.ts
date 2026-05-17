import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { analyzeFileAtRepoRoot } from "./helpers/analyze-file.js";

const root = resolve(import.meta.dirname, "..");

describe("rules R3–R8", () => {
  it("R3 flags eval", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/05-eval-json-config.ts",
    );
    expect(findings.some((f) => f.ruleId === "R3")).toBe(true);
  });

  it("R4 flags sk_live secret", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/02-hardcoded-credentials.js",
    );
    expect(findings.some((f) => f.ruleId === "R4")).toBe(true);
  });

  it("R5 flags readFileSync in async", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/06-async-readfilesync.ts",
    );
    expect(findings.some((f) => f.ruleId === "R5")).toBe(true);
  });

  it("R6 flags empty catch", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/07-empty-catch.ts",
    );
    expect(findings.some((f) => f.ruleId === "R6")).toBe(true);
  });

  it("R7 flags SQL concat", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/08-sql-concat.ts",
    );
    expect(findings.some((f) => f.ruleId === "R7")).toBe(true);
  });

  it("R8 flags fetch without await", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/09-floating-promise.ts",
    );
    expect(findings.some((f) => f.ruleId === "R8")).toBe(true);
  });
});
