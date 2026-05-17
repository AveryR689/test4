import { describe, expect, it } from "vitest";
import { toSarif } from "../src/report/sarif.js";
import { createFinding } from "../src/types/finding.js";

describe("SARIF reporter", () => {
  it("emits valid SARIF 2.1.0 with results", () => {
    const finding = createFinding({
      ruleId: "R1",
      message: "unreachable code",
      filePath: "src/f.ts",
      startLine: 3,
      startColumn: 1,
      endLine: 3,
      endColumn: 10,
    });

    const json = JSON.parse(
      toSarif({ findings: [finding], warnings: [] }),
    ) as {
      version: string;
      runs: { results: unknown[]; tool: { driver: { rules: unknown[] } } }[];
    };

    expect(json.version).toBe("2.1.0");
    expect(json.runs[0]!.results).toHaveLength(1);
    expect(json.runs[0]!.tool.driver.rules.length).toBeGreaterThan(0);
  });
});
