import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import {
  analyzeFixture,
  assertFixture,
  loadFixtureCases,
} from "./helpers/fixtures.js";

const root = resolve(import.meta.dirname, "..");

describe("golden fixtures (project-based scenarios)", () => {
  it("loads four fixture directories", async () => {
    const cases = await loadFixtureCases();
    expect(cases.map((c) => c.name)).toEqual([
      "analyze-diff-dead-log",
      "clean-analyze-pipeline",
      "exit-code-after-throw",
      "loop-heuristic-always-on",
    ]);
  });

  it.each([
    "analyze-diff-dead-log",
    "loop-heuristic-always-on",
    "exit-code-after-throw",
    "clean-analyze-pipeline",
  ])("%s matches expected.json", async (name) => {
    const cases = await loadFixtureCases();
    const fixture = cases.find((c) => c.name === name);
    expect(fixture).toBeDefined();

    const findings = await analyzeFixture(root, fixture!);
    expect(() => assertFixture(findings, fixture!.expected)).not.toThrow();
  });
});

describe("fixture scenarios (rules)", () => {
  it("R1: analyze-diff dead log after return", async () => {
    const findings = await analyzeFixture(root, {
      name: "analyze-diff-dead-log",
      sourcePath: "fixtures/analyze-diff-dead-log/bad.ts",
      expected: { minFindings: 1, rules: ["R1"] },
    });
    expect(findings.some((f) => f.ruleId === "R1")).toBe(true);
  });

  it("R2: loop heuristic debug if (true)", async () => {
    const findings = await analyzeFixture(root, {
      name: "loop-heuristic-always-on",
      sourcePath: "fixtures/loop-heuristic-always-on/bad.ts",
      expected: { minFindings: 1, rules: ["R2"] },
    });
    expect(findings.some((f) => f.ruleId === "R2")).toBe(true);
  });

  it("R1: exit code helper unreachable return", async () => {
    const findings = await analyzeFixture(root, {
      name: "exit-code-after-throw",
      sourcePath: "fixtures/exit-code-after-throw/bad.ts",
      expected: { minFindings: 1, rules: ["R1"] },
    });
    expect(findings.some((f) => f.ruleId === "R1")).toBe(true);
  });

  it("clean pipeline: no findings", async () => {
    const findings = await analyzeFixture(root, {
      name: "clean-analyze-pipeline",
      sourcePath: "fixtures/clean-analyze-pipeline/good.ts",
      expected: { minFindings: 0, rules: [] },
    });
    expect(findings.length).toBe(0);
  });
});
