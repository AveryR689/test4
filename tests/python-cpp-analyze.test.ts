import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { analyzeFileAtRepoRoot } from "./helpers/analyze-file.js";

const root = resolve(import.meta.dirname, "..");

describe("Python analyzer", () => {
  it("PY1 flags requests.get inside async def", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/01-async-blocking-requests.py",
    );
    expect(findings.some((f) => f.ruleId === "PY1")).toBe(true);
  });

  it("PY2 flags client-writable is_admin", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/04-missing-auth-gate.py",
    );
    expect(findings.some((f) => f.ruleId === "PY2")).toBe(true);
  });
});

describe("C++ analyzer", () => {
  it("CPP1 flags strcpy into stack buffer", async () => {
    const findings = await analyzeFileAtRepoRoot(
      root,
      "tests/ai-misses/samples/03-buffer-overflow-strcpy.cpp",
    );
    expect(findings.some((f) => f.ruleId === "CPP1")).toBe(true);
  });
});
